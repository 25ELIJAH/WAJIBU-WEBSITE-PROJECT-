import "server-only";
import { db } from "./db";
import { sendMail } from "./mail";
import { absoluteUrl } from "./origin";
import { renderEmail } from "./email-template";

/** Every alert goes out as a branded email with a button back to the right page of the portal. */
async function alertMail(to: string | string[], title: string, body: string, href: string, label: string) {
  const url = await absoluteUrl(href || "/portal");
  const { html, text } = renderEmail({ heading: title, paragraphs: body.split(/\n{2,}/).filter(Boolean), cta: url ? { label, href: url } : undefined, note: "You are receiving this because of your account on the WAJIBU Charity Portal." });
  return sendMail({ to, subject: title, text, html });
}

/** In-app notification for every user of an organisation (plus email). */
export async function notifyOrganisation(organisationId: string, title: string, body = "", href = "") {
  const users = await db.user.findMany({ where: { organisationId, active: true } });
  await Promise.all(
    users.map(async (u) => {
      await db.notification.create({ data: { userId: u.id, title, body, href } });
      await alertMail(u.email, title, body, href || "/portal", "Open the portal");
    })
  );
}

/** In-app notification for every WAJIBU admin, plus an email to the admin mailbox. */
export async function notifyAdmins(title: string, body = "", href = "") {
  const admins = await db.user.findMany({ where: { role: "ADMIN", active: true } });
  await Promise.all(admins.map((u) => db.notification.create({ data: { userId: u.id, title, body, href } })));
  const to = process.env.NOTIFY_EMAIL ?? "Admin1@wajibu.uk";
  await alertMail(to, title, body, href || "/admin", "Open admin");
}

export const audit = (actorId: string | null, action: string, detail = "") =>
  db.auditLog.create({ data: { actorId, action, detail } });
