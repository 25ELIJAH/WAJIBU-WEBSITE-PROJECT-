import { z } from "zod";
import { db } from "@/lib/portal/db";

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
  await db.subscriber.upsert({ where: { email }, create: { email, page }, update: {} });
  return Response.json({ ok: true });
}
