import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/portal/db";
import { emailConfigured, sendMail } from "@/lib/portal/mail";
import { siteOrigin } from "@/lib/portal/origin";
import { parseSectors } from "@/lib/portal/constants";
import { getSectorLabels } from "@/lib/portal/sectors";
import { suggest } from "@/lib/portal/matching";
import { loadAttention } from "@/lib/portal/attention";
import { digestOptOuts } from "@/lib/portal/prefs";
import { adminDigest, charityDigest, companyDigest, type Digest } from "@/lib/portal/digest";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DAY = 24 * 60 * 60 * 1000;

function authorised(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false; // never open when no secret is configured
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return given.length === want.length && timingSafeEqual(given, want);
}

/**
 * Weekly digest emails, called by the Vercel cron in vercel.json (which sends `Authorization: Bearer CRON_SECRET`).
 * It does nothing unless DIGEST_ENABLED=1 and email is configured, and nobody is emailed twice in 6 days.
 */
export async function GET(req: Request) {
  if (!authorised(req)) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  if (process.env.DIGEST_ENABLED !== "1" || !emailConfigured()) {
    return NextResponse.json({ skipped: true, reason: "digest not enabled or email not configured" });
  }

  const origin = await siteOrigin().catch(() => "https://wajibu.uk");
  const now = Date.now();
  const weekAgo = new Date(now - 7 * DAY);
  const labels = await getSectorLabels();
  const users = await db.user.findMany({ where: { active: true }, include: { organisation: true } });

  const [newCharities, attention] = await Promise.all([
    db.charityProfile.findMany({
      where: { published: true, organisation: { status: "APPROVED", createdAt: { gte: weekAgo } } },
      include: { organisation: true },
    }),
    loadAttention(),
  ]);
  const candidates = newCharities.map((c) => ({
    id: c.id,
    name: c.organisation.name,
    text: `${c.organisation.name} ${c.summary}`,
    sectorLabels: parseSectors(c.sectors).map((k) => labels[k] ?? k),
  }));

  const optedOut = await digestOptOuts(users.map((u) => u.id));
  let sent = 0;
  for (const u of users) {
    if (optedOut.has(u.id)) continue;
    if (u.organisation && u.organisation.status !== "APPROVED") continue;
    const already = await db.auditLog.findFirst({ where: { action: "digest.sent", actorId: u.id, createdAt: { gte: new Date(now - 6 * DAY) } }, select: { id: true } });
    if (already) continue;

    let digest: Digest | null = null;
    if (u.role === "ADMIN") {
      digest = adminDigest(u.name, origin, attention);
    } else if (u.role === "COMPANY" && u.organisationId) {
      const [profile, shortlisted] = await Promise.all([
        db.companyProfile.findUnique({ where: { organisationId: u.organisationId } }),
        db.shortlist.findMany({ where: { companyId: u.organisationId }, select: { charityId: true } }),
      ]);
      const mine = new Set(shortlisted.map((s) => s.charityId));
      const fresh = candidates.filter((c) => !mine.has(c.id));
      const text = profile?.values?.trim() || profile?.industry || "";
      const fits = suggest(text, fresh, 3).map((s) => ({ name: fresh.find((c) => c.id === s.id)!.name, because: s.because }));
      digest = companyDigest(u.name, origin, { newCharities: fresh.length, fits });
    } else if (u.role === "CHARITY" && u.organisationId) {
      const charity = await db.charityProfile.findUnique({ where: { organisationId: u.organisationId }, select: { id: true, published: true } });
      if (charity?.published) {
        const [viewers, shortlists] = await Promise.all([
          db.profileView.findMany({ where: { charityId: charity.id, createdAt: { gte: weekAgo } }, select: { companyId: true }, distinct: ["companyId"] }),
          db.shortlist.count({ where: { charityId: charity.id, createdAt: { gte: weekAgo } } }),
        ]);
        digest = charityDigest(u.name, origin, { viewers: viewers.length, shortlists });
      }
    }
    if (!digest) continue;

    if (await sendMail({ to: u.email, subject: digest.subject, text: digest.text })) {
      await db.auditLog.create({ data: { actorId: u.id, action: "digest.sent", detail: digest.subject } });
      sent++;
    }
  }
  return NextResponse.json({ sent });
}
