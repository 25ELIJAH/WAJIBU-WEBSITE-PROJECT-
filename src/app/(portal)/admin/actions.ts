"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { audit, notifyOrganisation } from "@/lib/portal/notify";
import { generateTempPassword, hashPassword } from "@/lib/portal/password";
import { sessionCutoff } from "@/lib/portal/token";
import { setFlash } from "@/lib/portal/flash";
import { COMPLIANCE_LEVELS, CONNECTION_STATUSES, parseSectors, slugify } from "@/lib/portal/constants";
import { getAllSectors } from "@/lib/portal/sectors";
import { prepareImage, type PreparedImage } from "@/lib/portal/storage";
import { emailConfigured, sendMail } from "@/lib/portal/mail";
import { absoluteUrl } from "@/lib/portal/origin";
import { renderEmail } from "@/lib/portal/email-template";
import { unsubscribePath } from "@/lib/portal/unsubscribe";
import { missingForPublish } from "@/lib/portal/readiness";
import { planImport, summarisePlan } from "@/lib/portal/import";
import { mergedProfile, photoOffset, planShortlists, mergedNote } from "@/lib/portal/merge";

const cuid = z.string().regex(/^[a-z0-9]{20,30}$/);
const text = (max: number) => z.string().trim().max(max);

/* ───────────────────────── organisations & access requests ───────────────────────── */

const newOrgSchema = z.object({
  type: z.enum(["CHARITY", "COMPANY"]),
  name: text(160).min(2),
  country: text(80).min(2),
  registeredNumber: text(60).optional().default(""),
  adminName: text(120).min(2),
  adminEmail: z.string().trim().toLowerCase().email().max(200),
});

/** Creates the organisation, its (empty) profile and its single administrator login. */
async function createOrganisationWithAdmin(actorId: string, d: z.infer<typeof newOrgSchema>) {
  const existing = await db.user.findUnique({ where: { email: d.adminEmail } });
  if (existing) return { error: "email" as const };

  const temp = generateTempPassword();
  const org = await db.organisation.create({
    data: {
      type: d.type,
      name: d.name,
      country: d.country,
      ...(d.type === "CHARITY"
        ? { charity: { create: { registeredNumber: d.registeredNumber || null } } }
        : { company: { create: {} } }),
      users: {
        create: {
          email: d.adminEmail,
          name: d.adminName,
          role: d.type,
          passwordHash: await hashPassword(temp),
          mustChangePassword: true,
        },
      },
    },
  });
  await audit(actorId, "org.create", `${org.id} ${d.type} ${d.name}`);
  const signIn = await absoluteUrl("/login");
  const welcome = renderEmail({
    heading: "Your account is ready",
    paragraphs: [`Hello ${d.adminName},`, `WAJIBU has approved ${d.name} and set you up as its portal administrator.`, "Sign in with this email address. WAJIBU will give you your temporary password separately."],
    cta: signIn ? { label: "Sign in", href: signIn } : undefined,
    note: "Questions? Write to Admin1@wajibu.uk.",
  });
  await sendMail({ to: d.adminEmail, subject: "Your WAJIBU Charity Portal account is ready", ...welcome });
  return { org, temp };
}

export async function approveRequest(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const requestId = cuid.safeParse(formData.get("requestId"));
  const parsed = newOrgSchema.safeParse({
    type: formData.get("type"),
    name: formData.get("name"),
    country: formData.get("country"),
    registeredNumber: formData.get("registeredNumber") ?? "",
    adminName: formData.get("adminName"),
    adminEmail: formData.get("adminEmail"),
  });
  if (!requestId.success || !parsed.success) redirect("/admin/requests?error=invalid");

  const res = await createOrganisationWithAdmin(admin.id, parsed.data);
  if ("error" in res) redirect("/admin/requests?error=email");

  await db.accessRequest.update({ where: { id: requestId.data }, data: { status: "APPROVED", decidedAt: new Date() } });
  await setFlash({
    title: `${parsed.data.name} approved`,
    lines: [
      `Administrator: ${parsed.data.adminName} <${parsed.data.adminEmail}>`,
      `Temporary password (shown once, pass it on securely): ${res.temp}`,
      "They will be asked to choose their own password at first sign-in.",
    ],
  });
  revalidatePath("/admin", "layout");
  redirect(`/admin/organisations/${res.org.id}`);
}

export async function rejectRequest(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const id = cuid.safeParse(formData.get("requestId"));
  if (!id.success) redirect("/admin/requests?error=invalid");
  const rejected = await db.accessRequest.update({ where: { id: id.data }, data: { status: "REJECTED", decidedAt: new Date() } });
  await audit(admin.id, "request.reject", id.data);
  const reply = renderEmail({
    heading: "An update on your request",
    paragraphs: [`Hello ${rejected.contactName},`, `Thank you for asking to join the WAJIBU Charity Portal for ${rejected.orgName}. We are not able to approve the request at this time.`, "If you would like to talk it through, reply to this email or write to Admin1@wajibu.uk."],
  });
  await sendMail({ to: rejected.email, subject: "An update on your WAJIBU access request", ...reply }).catch(() => false);
  revalidatePath("/admin/requests");
  redirect("/admin/requests?msg=rejected");
}

export async function createOrganisation(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const parsed = newOrgSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/admin/organisations?error=invalid");
  const res = await createOrganisationWithAdmin(admin.id, parsed.data);
  if ("error" in res) redirect("/admin/organisations?error=email");
  await setFlash({
    title: `${parsed.data.name} created`,
    lines: [
      `Administrator: ${parsed.data.adminName} <${parsed.data.adminEmail}>`,
      `Temporary password (shown once, pass it on securely): ${res.temp}`,
    ],
  });
  redirect(`/admin/organisations/${res.org.id}`);
}

const orgSchema = z.object({
  orgId: cuid,
  name: text(160).min(2),
  country: text(80).min(2),
  status: z.enum(["APPROVED", "SUSPENDED"]),
});

export async function updateOrganisation(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const p = orgSchema.safeParse(Object.fromEntries(formData));
  if (!p.success) redirect("/admin/organisations?error=invalid");
  const { orgId, ...data } = p.data;
  const was = await db.organisation.findUnique({ where: { id: orgId }, select: { status: true } });
  await db.organisation.update({ where: { id: orgId }, data });
  if (was && was.status !== data.status) {
    if (data.status === "SUSPENDED") await notifyOrganisation(orgId, "Your account has been paused", "WAJIBU has paused access to your portal account. To find out why or to restore it, write to Admin1@wajibu.uk.");
    else await notifyOrganisation(orgId, "Your account is active again", "WAJIBU has restored access to your portal account. You can sign in as before.", "/login");
  }
  await audit(admin.id, "org.update", orgId);
  revalidatePath(`/admin/organisations/${orgId}`);
  redirect(`/admin/organisations/${orgId}?msg=saved`);
}

/**
 * One action on several organisations at once, from the Organisations list. Publishing skips any charity that
 * is not complete (summary, number, sector, photo, administrator) so a half-finished profile never goes live by accident.
 */
export async function bulkOrganisations(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const action = String(formData.get("bulk") ?? "");
  const rawBack = String(formData.get("back") ?? "");
  const back = rawBack.startsWith("/admin/organisations") && !rawBack.includes("//") ? rawBack : "/admin/organisations";
  const go = (qs: string) => redirect(`${back}${back.includes("?") ? "&" : "?"}${qs}`);
  const orgIds = [...new Set(formData.getAll("orgId").map(String).filter((id) => cuid.safeParse(id).success))].slice(0, 200);
  if (!orgIds.length) go("msg=bulknone");

  let done = 0;
  let skipped = 0;
  if (action === "publish") {
    const charities = await db.charityProfile.findMany({
      where: { organisationId: { in: orgIds }, published: false, organisation: { status: "APPROVED" } },
      include: { organisation: { include: { users: { select: { id: true }, take: 1 } } }, _count: { select: { photos: true } } },
    });
    for (const c of charities) {
      const missing = missingForPublish({ summary: c.summary, registeredNumber: c.registeredNumber, sectors: c.sectors, photoCount: c._count.photos }, c.organisation.users.length > 0);
      if (missing.length) { skipped++; continue; }
      await db.charityProfile.update({ where: { id: c.id }, data: { published: true } });
      await notifyOrganisation(c.organisationId, "Your profile is now live", "WAJIBU has published your charity profile. Companies signed in to the portal can now find it in the directory.", "/portal");
      await audit(admin.id, "charity.publish", c.organisationId);
      done++;
    }
  } else if (action === "unpublish") {
    const live = await db.charityProfile.findMany({ where: { organisationId: { in: orgIds }, published: true }, select: { organisationId: true } });
    done = (await db.charityProfile.updateMany({ where: { organisationId: { in: orgIds }, published: true }, data: { published: false } })).count;
    for (const c of live) await notifyOrganisation(c.organisationId, "Your profile is hidden for now", "WAJIBU has taken your charity profile out of the directory. Companies cannot see it until it is published again.", "/portal");
  } else if (action === "suspend") {
    const target = await db.organisation.findMany({ where: { id: { in: orgIds }, status: "APPROVED" }, select: { id: true } });
    done = (await db.organisation.updateMany({ where: { id: { in: orgIds }, status: "APPROVED" }, data: { status: "SUSPENDED" } })).count;
    for (const o of target) await notifyOrganisation(o.id, "Your account has been paused", "WAJIBU has paused access to your portal account. To find out why or to restore it, write to Admin1@wajibu.uk.");
  } else if (action === "activate") {
    const target = await db.organisation.findMany({ where: { id: { in: orgIds }, status: "SUSPENDED" }, select: { id: true } });
    done = (await db.organisation.updateMany({ where: { id: { in: orgIds }, status: "SUSPENDED" }, data: { status: "APPROVED" } })).count;
    for (const o of target) await notifyOrganisation(o.id, "Your account is active again", "WAJIBU has restored access to your portal account. You can sign in as before.", "/login");
  } else {
    go("error=invalid");
  }
  await audit(admin.id, "org.bulk", `${action}: ${done} done, ${skipped} skipped`);
  revalidatePath("/admin/organisations");
  go(`msg=bulk&did=${action}&n=${done}&skipped=${skipped}`);
}

const charitySchema = z.object({
  orgId: cuid,
  registeredNumber: text(60).optional().default(""),
  summary: text(5000).optional().default(""),
  complianceLevel: z.coerce.number().int().min(0).max(COMPLIANCE_LEVELS.length - 1),
});

export async function updateCharityProfile(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const p = charitySchema.safeParse(Object.fromEntries(formData));
  if (!p.success) redirect("/admin/organisations?error=invalid");
  const known = new Set((await getAllSectors()).map((s) => s.key));
  const sectors = formData.getAll("sectors").map(String).filter((s) => known.has(s));
  const { orgId, registeredNumber, summary, complianceLevel } = p.data;
  const before = await db.charityProfile.findUnique({ where: { organisationId: orgId }, select: { published: true } });
  const published = formData.get("published") === "on";
  await db.charityProfile.update({
    where: { organisationId: orgId },
    data: {
      registeredNumber: registeredNumber || null,
      summary,
      complianceLevel,
      sectors: sectors.join(","),
      featured: formData.get("featured") === "on",
      published,
    },
  });
  await audit(admin.id, "charity.update", orgId);
  // Tell the charity once, when the profile first goes live (not on every later save).
  if (published && before && !before.published) {
    await notifyOrganisation(
      orgId,
      "Your profile is now live",
      "WAJIBU has published your charity profile. Companies signed in to the portal can now find it in the directory.",
      "/portal"
    );
    await audit(admin.id, "charity.publish", orgId);
  }
  if (!published && before?.published) {
    await notifyOrganisation(orgId, "Your profile is hidden for now", "WAJIBU has taken your charity profile out of the directory. Companies cannot see it until it is published again.", "/portal");
  }
  revalidatePath(`/admin/organisations/${orgId}`);
  redirect(`/admin/organisations/${orgId}?msg=saved`);
}

export async function updateCompanyProfile(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const orgId = cuid.safeParse(formData.get("orgId"));
  if (!orgId.success) redirect("/admin/organisations?error=invalid");
  await db.companyProfile.update({
    where: { organisationId: orgId.data },
    data: {
      industry: String(formData.get("industry") ?? "").trim().slice(0, 160),
      values: String(formData.get("values") ?? "").trim().slice(0, 4000),
    },
  });
  await audit(admin.id, "company.update", orgId.data);
  redirect(`/admin/organisations/${orgId.data}?msg=saved`);
}

/** Only WAJIBU administrators upload photos. Charities and companies have no upload capability. */
export async function uploadPhoto(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const orgId = cuid.safeParse(formData.get("orgId"));
  const file = formData.get("photo");
  if (!orgId.success || !(file instanceof File) || file.size === 0) redirect(`/admin/organisations?error=invalid`);
  const charity = await db.charityProfile.findUnique({ where: { organisationId: orgId.data } });
  if (!charity) redirect("/admin/organisations?error=invalid");

  let img: PreparedImage;
  try {
    img = await prepareImage(file);
  } catch (e) {
    redirect(`/admin/organisations/${orgId.data}?error=${encodeURIComponent(e instanceof Error ? e.message : "upload")}`);
  }
  const count = await db.photo.count({ where: { charityId: charity.id } });
  await db.photo.create({
    data: { charityId: charity.id, file: img.file, data: img.data, mime: img.mime, caption: String(formData.get("caption") ?? "").trim().slice(0, 160), sort: count },
  });
  await audit(admin.id, "photo.add", `${charity.id} ${img.file}`);
  revalidatePath(`/admin/organisations/${orgId.data}`);
  redirect(`/admin/organisations/${orgId.data}?msg=photo`);
}

export async function deletePhoto(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const id = cuid.safeParse(formData.get("photoId"));
  if (!id.success) redirect("/admin/organisations?error=invalid");
  const photo = await db.photo.findUnique({ where: { id: id.data }, include: { charity: true } });
  if (!photo) redirect("/admin/organisations?error=invalid");
  await db.photo.delete({ where: { id: photo.id } });
  await audit(admin.id, "photo.delete", photo.id);
  redirect(`/admin/organisations/${photo.charity.organisationId}?msg=saved`);
}

export async function updatePhotoCaption(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const id = cuid.safeParse(formData.get("photoId"));
  if (!id.success) redirect("/admin/organisations?error=invalid");
  const photo = await db.photo.findUnique({ where: { id: id.data }, include: { charity: true } });
  if (!photo) redirect("/admin/organisations?error=invalid");
  const caption = String(formData.get("caption") ?? "").trim().slice(0, 160);
  await db.photo.update({ where: { id: photo.id }, data: { caption } });
  await audit(admin.id, "photo.caption", photo.id);
  revalidatePath(`/admin/organisations/${photo.charity.organisationId}`);
  redirect(`/admin/organisations/${photo.charity.organisationId}?msg=saved`);
}

/** Moves a photo one place earlier or later; the first photo is the one companies see first. */
export async function movePhoto(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const id = cuid.safeParse(formData.get("photoId"));
  const dir = formData.get("dir") === "up" ? -1 : formData.get("dir") === "down" ? 1 : 0;
  if (!id.success || !dir) redirect("/admin/organisations?error=invalid");
  const photo = await db.photo.findUnique({ where: { id: id.data }, include: { charity: true } });
  if (!photo) redirect("/admin/organisations?error=invalid");
  const all = await db.photo.findMany({ where: { charityId: photo.charityId }, orderBy: [{ sort: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const from = all.findIndex((p) => p.id === photo.id);
  const to = from + dir;
  if (from >= 0 && to >= 0 && to < all.length) {
    [all[from], all[to]] = [all[to], all[from]];
    await db.$transaction(all.map((p, i) => db.photo.update({ where: { id: p.id }, data: { sort: i } })));
    await audit(admin.id, "photo.move", photo.id);
  }
  redirect(`/admin/organisations/${photo.charity.organisationId}?msg=saved`);
}

/* ───────────────────────── users ───────────────────────── */

export async function resetPassword(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const userId = cuid.safeParse(formData.get("userId"));
  if (!userId.success) redirect("/admin/organisations?error=invalid");
  const user = await db.user.findUnique({ where: { id: userId.data } });
  if (!user) redirect("/admin/organisations?error=invalid");
  const temp = generateTempPassword();
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(temp), mustChangePassword: true, active: true, sessionsValidFrom: sessionCutoff() } });
  await audit(admin.id, "user.reset", user.id);
  await setFlash({
    title: `Password reset for ${user.name}`,
    lines: [`Temporary password (shown once, pass it on securely): ${temp}`],
  });
  redirect(user.organisationId ? `/admin/organisations/${user.organisationId}` : "/admin");
}

const adminChangeSchema = z.object({
  orgId: cuid,
  adminName: text(120).min(2),
  adminEmail: z.string().trim().toLowerCase().email().max(200),
});

/** WAJIBU chooses (or changes) the single administrator of an organisation. */
export async function setOrganisationAdministrator(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const p = adminChangeSchema.safeParse(Object.fromEntries(formData));
  if (!p.success) redirect("/admin/organisations?error=invalid");
  const org = await db.organisation.findUnique({ where: { id: p.data.orgId }, include: { users: true } });
  if (!org) redirect("/admin/organisations?error=invalid");

  const clash = await db.user.findUnique({ where: { email: p.data.adminEmail } });
  if (clash && clash.organisationId !== org.id) redirect(`/admin/organisations/${org.id}?error=email`);

  const temp = generateTempPassword();
  // One administrator per organisation: replace whoever held the login before.
  await db.user.deleteMany({ where: { organisationId: org.id, NOT: { email: p.data.adminEmail } } });
  await db.user.upsert({
    where: { email: p.data.adminEmail },
    update: { name: p.data.adminName, active: true },
    create: {
      email: p.data.adminEmail,
      name: p.data.adminName,
      role: org.type,
      organisationId: org.id,
      passwordHash: await hashPassword(temp),
      mustChangePassword: true,
    },
  });
  await audit(admin.id, "org.admin", `${org.id} ${p.data.adminEmail}`);
  if (!clash) {
    await setFlash({
      title: `Administrator set for ${org.name}`,
      lines: [`${p.data.adminName} <${p.data.adminEmail}>`, `Temporary password (shown once, pass it on securely): ${temp}`],
    });
  }
  redirect(`/admin/organisations/${org.id}?msg=saved`);
}

/** Organisations cannot delete themselves; they ask WAJIBU, who deletes. */
export async function deleteOrganisation(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const orgId = cuid.safeParse(formData.get("orgId"));
  if (!orgId.success) redirect("/admin/organisations?error=invalid");
  const org = await db.organisation.findUnique({ where: { id: orgId.data }, include: { charity: { include: { photos: true } } } });
  if (!org) redirect("/admin/organisations?error=invalid");
  if (String(formData.get("confirm") ?? "").trim() !== org.name) redirect(`/admin/organisations/${org.id}?error=confirm`);

  await db.organisation.delete({ where: { id: org.id } }); // cascades users, profile, shortlist, connections…
  await audit(admin.id, "org.delete", `${org.id} ${org.name}`);
  revalidatePath("/admin", "layout");
  redirect("/admin/organisations?msg=deleted");
}

/* ───────────────────────── merge duplicate charities ───────────────────────── */

/**
 * Folds a duplicate charity (`dropId`) into the one to keep (`keepId`): photos, shortlists, connection requests and
 * profile views move across, empty profile fields are filled from the duplicate, and the duplicate organisation is
 * deleted. If the kept charity has no administrator, the duplicate's login moves to it.
 */
export async function mergeCharities(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const keepId = cuid.safeParse(formData.get("keepId"));
  const dropId = cuid.safeParse(formData.get("dropId"));
  if (!keepId.success || !dropId.success || keepId.data === dropId.data) redirect("/admin/organisations?error=invalid");
  const [keep, drop] = await Promise.all([
    db.organisation.findUnique({ where: { id: keepId.data }, include: { charity: { include: { photos: true } }, users: true } }),
    db.organisation.findUnique({ where: { id: dropId.data }, include: { charity: { include: { photos: true } }, users: true } }),
  ]);
  if (!keep?.charity || !drop?.charity) redirect("/admin/organisations?error=invalid");
  if (String(formData.get("confirm") ?? "").trim() !== drop.name) redirect(`/admin/organisations/${keep.id}/merge?from=${drop.id}&error=confirm`);

  const k = keep.charity;
  const d = drop.charity;
  const photoBase = photoOffset(k.photos.map((p) => p.sort));

  await db.$transaction(async (tx) => {
    await tx.photo.updateMany({ where: { charityId: d.id }, data: { charityId: k.id, sort: { increment: photoBase } } });
    const mine = (await tx.shortlist.findMany({ where: { charityId: k.id }, select: { companyId: true } })).map((s) => s.companyId);
    const theirs = await tx.shortlist.findMany({ where: { charityId: d.id }, select: { id: true, companyId: true, note: true } });
    const plan = planShortlists(mine, theirs);
    // A company that had both keeps one entry: carry the duplicate's private note across before removing it
    for (const e of theirs.filter((t) => t.note && plan.remove.includes(t.id))) {
      const kept = await tx.shortlist.findUnique({ where: { companyId_charityId: { companyId: e.companyId, charityId: k.id } } });
      if (kept) await tx.shortlist.update({ where: { id: kept.id }, data: { note: mergedNote(kept.note, e.note) } });
    }
    await tx.shortlist.deleteMany({ where: { id: { in: plan.remove } } });
    await tx.shortlist.updateMany({ where: { id: { in: plan.move } }, data: { charityId: k.id } });
    await tx.connection.updateMany({ where: { charityId: d.id }, data: { charityId: k.id } });
    await tx.profileView.updateMany({ where: { charityId: d.id }, data: { charityId: k.id } });
    await tx.charityProfile.update({ where: { id: k.id }, data: mergedProfile(k, d) });
    if (keep.users.length === 0 && drop.users.length > 0) await tx.user.updateMany({ where: { organisationId: drop.id }, data: { organisationId: keep.id } });
    await tx.organisation.delete({ where: { id: drop.id } });
  });

  await audit(admin.id, "org.merge", `${keep.id} ${drop.name}`);
  revalidatePath("/admin", "layout");
  revalidatePath("/portal", "layout");
  redirect(`/admin/organisations/${keep.id}?msg=merged`);
}

/* ───────────────────────── connections ───────────────────────── */

const connSchema = z.object({
  connectionId: cuid,
  status: z.enum(CONNECTION_STATUSES),
  adminNote: text(2000).optional().default(""),
});

export async function updateConnection(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const p = connSchema.safeParse(Object.fromEntries(formData));
  if (!p.success) redirect("/admin/connections?error=invalid");
  const before = await db.connection.findUnique({ where: { id: p.data.connectionId }, include: { charity: { include: { organisation: true } } } });
  if (!before) redirect("/admin/connections?error=invalid");

  // Keep what changed, so an overwritten note or an earlier status is not lost
  const events: { kind: string; text: string; actorName: string }[] = [];
  if (before.status !== p.data.status) events.push({ kind: "STATUS", text: p.data.status, actorName: admin.name });
  if (before.adminNote !== p.data.adminNote) events.push({ kind: "NOTE", text: p.data.adminNote, actorName: admin.name });
  await db.connection.update({ where: { id: before.id }, data: { status: p.data.status, adminNote: p.data.adminNote, events: { create: events } } });
  if (before.status !== p.data.status && p.data.status === "IN_PROGRESS") {
    await notifyOrganisation(before.companyId, "WAJIBU is in contact", `WAJIBU has started work on your connection with ${before.charity.organisation.name}.`, "/portal");
    // company names stay private, so the charity only hears that someone is interested
    await notifyOrganisation(before.charity.organisationId, "A company would like to connect", "WAJIBU is in touch about a company interested in your work. Company names stay private until WAJIBU introduces you.", "/portal");
  }
  if (before.status !== p.data.status && p.data.status === "CLOSED") {
    await notifyOrganisation(before.companyId, "Your connection request is closed", `WAJIBU has closed your request to connect with ${before.charity.organisation.name}. Write to Admin1@wajibu.uk if you would like to pick it up again.`, "/portal");
  }
  await audit(admin.id, "connection.update", `${before.id} ${p.data.status}`);
  revalidatePath("/admin/connections");
  redirect("/admin/connections?msg=saved");
}

/* ───────────────────────── WAJIBU staff ───────────────────────── */

const staffSchema = z.object({
  name: text(120).min(2),
  email: z.string().trim().toLowerCase().email().max(200),
});

/** Adds another WAJIBU administrator (role ADMIN, no organisation). */
export async function addStaff(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const p = staffSchema.safeParse(Object.fromEntries(formData));
  if (!p.success) redirect("/admin/staff?error=invalid");
  if (await db.user.findUnique({ where: { email: p.data.email } })) redirect("/admin/staff?error=email");
  const temp = generateTempPassword();
  await db.user.create({
    data: { email: p.data.email, name: p.data.name, role: "ADMIN", passwordHash: await hashPassword(temp), mustChangePassword: true },
  });
  await audit(admin.id, "staff.add", p.data.email);
  const staffUrl = await absoluteUrl("/login");
  const hello = renderEmail({
    heading: "You are now a WAJIBU administrator",
    paragraphs: [`Hello ${p.data.name},`, "You can now manage the WAJIBU Charity Portal. Your temporary password will be passed on to you separately. You choose your own at first sign in."],
    cta: staffUrl ? { label: "Sign in", href: staffUrl } : undefined,
  });
  await sendMail({ to: p.data.email, subject: "You are now a WAJIBU administrator", ...hello }).catch(() => false);
  await setFlash({
    title: `${p.data.name} added as a WAJIBU administrator`,
    lines: [`${p.data.email}`, `Temporary password (shown once, pass it on securely): ${temp}`],
  });
  redirect("/admin/staff");
}

/** Activate or deactivate a staff account. You cannot deactivate yourself or the last active administrator. */
export async function setStaffActive(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const id = cuid.safeParse(formData.get("userId"));
  const active = formData.get("active") === "1";
  if (!id.success) redirect("/admin/staff?error=invalid");
  if (!active) {
    if (id.data === admin.id) redirect("/admin/staff?error=self");
    const others = await db.user.count({ where: { role: "ADMIN", active: true, NOT: { id: id.data } } });
    if (others === 0) redirect("/admin/staff?error=last");
  }
  await db.user.update({ where: { id: id.data, role: "ADMIN" }, data: { active } });
  await audit(admin.id, active ? "staff.activate" : "staff.deactivate", id.data);
  revalidatePath("/admin/staff");
  redirect("/admin/staff?msg=saved");
}

/** For a colleague who has lost their phone and recovery codes. They sign in with just their password afterwards. */
export async function resetStaffTwoStep(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const id = cuid.safeParse(formData.get("userId"));
  if (!id.success || id.data === admin.id) redirect("/admin/staff?error=invalid"); // your own is managed under Security
  await db.user.update({ where: { id: id.data, role: "ADMIN" }, data: { totpSecret: "", totpEnabledAt: null, totpLastStep: 0, totpRecovery: "", sessionsValidFrom: sessionCutoff() } });
  await audit(admin.id, "twostep.reset", id.data);
  revalidatePath("/admin/staff");
  redirect("/admin/staff?msg=saved");
}

/** An unsubscribe request from a newsletter reader. */
export async function removeSubscriber(formData: FormData) {
  await requireUser("ADMIN");
  const id = cuid.safeParse(formData.get("id"));
  if (id.success) await db.subscriber.deleteMany({ where: { id: id.data } });
  revalidatePath("/admin/subscribers");
}

/* ───────────────────────── newsletter and article updates ───────────────────────── */

const MAX_NEWSLETTER = 500;

/** One email to everyone on the newsletter list, with a signed unsubscribe link in each. Three a day. */
export async function sendNewsletter(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const p = z
    .object({
      subject: text(120).min(2),
      message: text(4000).min(2),
      linkLabel: text(60).optional().default(""),
      linkPath: text(300).optional().default(""),
      confirm: z.literal("yes"),
    })
    .safeParse(Object.fromEntries(formData));
  if (!p.success) redirect("/admin/subscribers?error=invalid");
  // a link is either a page of the site ("/insights") or a full https address
  if (p.data.linkPath && !/^(\/[A-Za-z0-9\-_/#?=&.%]*|https:\/\/[^\s]+)$/.test(p.data.linkPath)) redirect("/admin/subscribers?error=link");
  if (!emailConfigured()) redirect("/admin/subscribers?error=email");
  const recent = await db.auditLog.count({ where: { action: "newsletter.sent", actorId: admin.id, createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } });
  if (recent >= 3) redirect("/admin/subscribers?error=limit");

  const list = await db.subscriber.findMany({ orderBy: { createdAt: "asc" }, take: MAX_NEWSLETTER, select: { email: true } });
  if (!list.length) redirect("/admin/subscribers?error=none");
  const link = p.data.linkPath ? (p.data.linkPath.startsWith("/") ? await absoluteUrl(p.data.linkPath) : p.data.linkPath) : null;
  await audit(admin.id, "newsletter.sent", `${p.data.subject} (${list.length})`);

  let sent = 0;
  for (let i = 0; i < list.length; i += 10) {
    const results = await Promise.all(
      list.slice(i, i + 10).map(async ({ email }) => {
        const unsub = await absoluteUrl(unsubscribePath(email));
        const mail = renderEmail({
          heading: p.data.subject,
          paragraphs: p.data.message.split(/\n{2,}/).filter(Boolean),
          cta: link ? { label: p.data.linkLabel || "Read more", href: link } : undefined,
          note: "You are receiving this because you subscribed to WAJIBU briefs on wajibu.uk.",
          unsubscribe: unsub ?? undefined,
        });
        return sendMail({ to: email, subject: p.data.subject, ...mail, ...(unsub ? { headers: { "List-Unsubscribe": `<${unsub}>` } } : {}) });
      })
    );
    sent += results.filter(Boolean).length;
  }
  redirect(`/admin/subscribers?sent=${sent}&of=${list.length}`);
}

/* ───────────────────────── deletion requests ───────────────────────── */

/** Decline an organisation's deletion request. (To approve it, delete the organisation from its page.) */
export async function declineDeletion(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const id = cuid.safeParse(formData.get("requestId"));
  if (!id.success) redirect("/admin/requests?error=invalid");
  const req = await db.deletionRequest.update({ where: { id: id.data }, data: { status: "DECLINED", decidedAt: new Date() } });
  await notifyOrganisation(req.organisationId, "Deletion request reviewed", "WAJIBU has reviewed your request and will contact you directly.");
  await audit(admin.id, "deletion.decline", id.data);
  revalidatePath("/admin/requests");
  redirect("/admin/requests?msg=declined");
}

/* ───────────────────────── announcements ───────────────────────── */

const MAX_ANNOUNCE_RECIPIENTS = 300;

/** One message to the administrators of a group of organisations: in-app notification plus email. Three a day. */
export async function sendAnnouncement(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const p = z
    .object({ to: z.enum(["charities", "companies", "all"]), subject: text(120).min(2), message: text(2000).min(2), confirm: z.literal("yes") })
    .safeParse(Object.fromEntries(formData));
  if (!p.success) redirect("/admin/announce?error=invalid");
  const recent = await db.auditLog.count({ where: { action: "announce.sent", actorId: admin.id, createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } });
  if (recent >= 3) redirect(`/admin/announce?to=${p.data.to}&error=limit`);

  const orgs = await db.organisation.findMany({
    where: { status: "APPROVED", users: { some: { active: true } }, ...(p.data.to === "charities" ? { type: "CHARITY" } : p.data.to === "companies" ? { type: "COMPANY" } : {}) },
    select: { id: true },
    take: MAX_ANNOUNCE_RECIPIENTS,
  });
  if (!orgs.length) redirect(`/admin/announce?to=${p.data.to}&error=none`);

  await audit(admin.id, "announce.sent", `${p.data.to}: ${p.data.subject} (${orgs.length})`);
  for (let i = 0; i < orgs.length; i += 10) {
    await Promise.all(orgs.slice(i, i + 10).map((o) => notifyOrganisation(o.id, p.data.subject, p.data.message, "/portal/notifications")));
  }
  redirect(`/admin/announce?to=${p.data.to}&sent=${orgs.length}`);
}

/* ───────────────────────── system status ───────────────────────── */

/** Sends one test message to the signed-in admin, so email can be proven to work end to end. Limited to 5 an hour. */
export async function sendTestEmail() {
  const admin = await requireUser("ADMIN");
  const recent = await db.auditLog.count({ where: { action: "mail.test", actorId: admin.id, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } } });
  if (recent >= 5) redirect("/admin/status?test=limit");
  if (!emailConfigured()) redirect("/admin/status?test=off");
  await audit(admin.id, "mail.test", "");
  const ok = await sendMail({
    to: admin.email,
    subject: "WAJIBU portal test email",
    text: `Hello ${admin.name},\n\nThis is a test message from the WAJIBU Charity Portal. If you can read it, email is working.\n\nWAJIBU Charity Portal`,
  });
  redirect(`/admin/status?test=${ok ? "sent" : "failed"}`);
}

/* ───────────────────────── bulk import (soft launch) ───────────────────────── */

/**
 * Imports charities from a CSV (e.g. exported from SharePoint). Columns (header row required):
 *   name, country, registered_number, sectors (separate with ;), summary, compliance_level (0-5), published (yes/no)
 * Charities are created without logins – assign each administrator afterwards from its page.
 * Rows whose name+country already exist are skipped. Nothing is published unless the row says "yes".
 */
export async function importCharities(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const file = formData.get("csv");
  if (!(file instanceof File) || file.size === 0) redirect("/admin/import?error=file");
  if (file.size > 1_000_000) redirect("/admin/import?error=size");

  const { parseCsv } = await import("@/lib/portal/csv");
  const rows = parseCsv(await file.text());
  if (rows.length < 2) redirect("/admin/import?error=empty");
  if (rows.length > 501) redirect("/admin/import?error=rows");

  const header = rows[0].map((h) => h.trim().toLowerCase().replace(/[\s-]+/g, "_"));
  if (header.indexOf("name") < 0 || header.indexOf("country") < 0) redirect("/admin/import?error=columns");

  // sector names (or keys) in the file -> sector keys, from the sectors WAJIBU manages
  const sectorLookup = new Map<string, string>();
  for (const sec of await getAllSectors()) {
    sectorLookup.set(sec.key.toLowerCase(), sec.key);
    sectorLookup.set(sec.label.toLowerCase(), sec.key);
  }
  const existing = await db.organisation.findMany({ where: { type: "CHARITY" }, select: { name: true, country: true, charity: { select: { registeredNumber: true } } } });
  const plan = planImport(header, rows.slice(1), {
    sectorLookup,
    maxLevel: COMPLIANCE_LEVELS.length - 1,
    existing: existing.map((e) => ({ name: e.name, country: e.country, registeredNumber: e.charity?.registeredNumber ?? null })),
  });
  const report = summarisePlan(plan);

  // "Check file" changes nothing: it only shows what an import would do
  if (formData.get("mode") === "check") {
    await setFlash({ title: `Check only, nothing saved: ${report.title}`, lines: report.lines });
    redirect("/admin/import");
  }

  let created = 0;
  for (const p of plan) {
    if (p.status !== "create" || !p.data) continue;
    const d = p.data;
    await db.organisation.create({
      data: {
        type: "CHARITY",
        name: d.name,
        country: d.country,
        charity: { create: { registeredNumber: d.registeredNumber, summary: d.summary, sectors: d.sectors.join(","), complianceLevel: d.level, published: d.published } },
      },
    });
    created++;
  }
  const skipped = plan.filter((p) => p.status === "skip").length;
  const problems = plan.filter((p) => p.status === "problem").length;

  await audit(admin.id, "charity.import", `created=${created} skipped=${skipped} problems=${problems}`);
  await setFlash({ title: `Import finished: ${report.title.replace(/^\d+ to create/, `${created} created`)}`, lines: report.lines });
  revalidatePath("/admin", "layout");
  redirect("/admin/import");
}

/* ───────────────────────── sectors ───────────────────────── */

export async function addSector(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const label = String(formData.get("label") ?? "").trim().slice(0, 60);
  const key = slugify(label);
  if (label.length < 2 || !key) redirect("/admin/sectors?error=invalid");
  if (await db.sector.findUnique({ where: { key } })) redirect("/admin/sectors?error=exists");
  const last = await db.sector.findFirst({ orderBy: { sort: "desc" } });
  await db.sector.create({ data: { key, label, sort: (last?.sort ?? 0) + 1 } });
  await audit(admin.id, "sector.add", key);
  revalidatePath("/admin/sectors");
  redirect("/admin/sectors?msg=saved");
}

/** Rename and/or hide a sector. The key never changes, so existing tags keep working. */
export async function updateSector(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const id = cuid.safeParse(formData.get("sectorId"));
  const label = String(formData.get("label") ?? "").trim().slice(0, 60);
  if (!id.success || label.length < 2) redirect("/admin/sectors?error=invalid");
  await db.sector.update({ where: { id: id.data }, data: { label, active: formData.get("active") === "on" } });
  await audit(admin.id, "sector.update", id.data);
  revalidatePath("/admin/sectors");
  redirect("/admin/sectors?msg=saved");
}

/** A sector can only be removed when no charity carries it (hide it instead otherwise). */
export async function deleteSector(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const id = cuid.safeParse(formData.get("sectorId"));
  if (!id.success) redirect("/admin/sectors?error=invalid");
  const sector = await db.sector.findUnique({ where: { id: id.data } });
  if (!sector) redirect("/admin/sectors?error=invalid");
  const profiles = await db.charityProfile.findMany({ where: { sectors: { contains: sector.key } }, select: { sectors: true } });
  if (profiles.some((p) => parseSectors(p.sectors).includes(sector.key))) redirect("/admin/sectors?error=inuse");
  await db.sector.delete({ where: { id: sector.id } });
  await audit(admin.id, "sector.delete", sector.key);
  revalidatePath("/admin/sectors");
  redirect("/admin/sectors?msg=saved");
}
