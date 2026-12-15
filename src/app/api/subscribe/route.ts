import { z } from "zod";
import { db } from "@/lib/portal/db";
import { sendMail } from "@/lib/portal/mail";
import { absoluteUrl } from "@/lib/portal/origin";
import { renderEmail } from "@/lib/portal/email-template";
import { unsubscribePath } from "@/lib/portal/unsubscribe";

export const dynamic = "force-dynamic";

const body = z.object({ email: z.string().trim().toLowerCase().max(200).pipe(z.email()), page: z.string().max(100).default("") });

/** A ceiling on new addresses per hour, so a script cannot fill the table. */
const HOURLY_LIMIT = 100;

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false }, { status: 400 });
  const recent = await db.subscriber.count({ where: { createdAt: { gte: new Date(Date.now() - 3_600_000) } } });
  if (recent >= HOURLY_LIMIT) return Response.json({ ok: false }, { status: 429 });
  const { email, page } = parsed.data;
  const known = await db.subscriber.findUnique({ where: { email }, select: { id: true } });
  if (!known) {
    await db.subscriber.create({ data: { email, page } });
    // A welcome note confirms the sign up and carries the unsubscribe link. It never blocks the reply.
    const unsub = await absoluteUrl(unsubscribePath(email));
    const mail = renderEmail({
      heading: "You are on the list",
      paragraphs: ["Thank you for subscribing to WAJIBU briefs.", "A new brief arrives by email, monthly and free. Each one is short and practical."],
      note: "You are receiving this because this address was added on wajibu.uk.",
      unsubscribe: unsub ?? undefined,
    });
    await sendMail({ to: email, subject: "Welcome to WAJIBU briefs", ...mail }).catch(() => false);
  }
  return Response.json({ ok: true });
}
