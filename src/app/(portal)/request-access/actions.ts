"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/portal/db";
import { notifyAdmins } from "@/lib/portal/notify";
import { sendMail } from "@/lib/portal/mail";
import { DAY_MS, HOUR_MS, accessRequestBlocked } from "@/lib/portal/limits";

const schema = z.object({
  type: z.enum(["CHARITY", "COMPANY"]),
  orgName: z.string().trim().min(2).max(160),
  country: z.string().trim().min(2).max(80),
  contactName: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: z.string().trim().max(40).optional().default(""),
  registeredNumber: z.string().trim().max(60).optional().default(""),
  message: z.string().trim().max(2000).optional().default(""),
  website: z.string().max(0).optional(), // honeypot: real people leave this empty
});

export async function submitRequest(formData: FormData) {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/request-access?error=invalid");
  const d = parsed.data;
  if (d.website) redirect("/request-access?sent=1"); // bot: pretend success

  const [sameEmail, siteWide] = await Promise.all([
    db.accessRequest.count({ where: { email: d.email, createdAt: { gt: new Date(Date.now() - DAY_MS) } } }),
    db.accessRequest.count({ where: { createdAt: { gt: new Date(Date.now() - HOUR_MS) } } }),
  ]);
  if (accessRequestBlocked(sameEmail, siteWide)) redirect("/request-access?error=many");

  const { website: _w, ...data } = d;
  await db.accessRequest.create({ data });
  await notifyAdmins(
    `New access request: ${d.orgName}`,
    `${d.type === "CHARITY" ? "Charity" : "Company"} in ${d.country}. Contact: ${d.contactName} <${d.email}>.`,
    "/admin/requests"
  );
  // Acknowledge by email so the requester knows it arrived. Never blocks or fails the request.
  await sendMail({
    to: d.email,
    subject: "We have received your WAJIBU access request",
    text: `Hello ${d.contactName},\n\nThank you for asking to join the WAJIBU Charity Portal on behalf of ${d.orgName}. We have received your request and a member of the WAJIBU team will review it and reply to this email address.\n\nNo account has been created yet, and you do not need to do anything else. If you did not make this request, you can ignore this message.\n\nWAJIBU Charity Portal`,
  }).catch(() => false);
  redirect("/request-access?sent=1");
}
