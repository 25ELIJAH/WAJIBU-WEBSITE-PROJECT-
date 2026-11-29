import "server-only";
import { db } from "./db";

/**
 * Email preferences are kept as entries in the activity log (the latest "pref.digest_off" or "pref.digest_on" for a
 * login wins), so no database change is needed. A login with no entry gets the weekly summary.
 */
export async function digestOptOuts(userIds: string[]): Promise<Set<string>> {
  if (!userIds.length) return new Set();
  const rows = await db.auditLog.findMany({
    where: { actorId: { in: userIds }, action: { in: ["pref.digest_off", "pref.digest_on"] } },
    orderBy: { createdAt: "desc" },
    select: { actorId: true, action: true },
  });
  const seen = new Set<string>();
  const off = new Set<string>();
  for (const r of rows) {
    if (!r.actorId || seen.has(r.actorId)) continue;
    seen.add(r.actorId);
    if (r.action === "pref.digest_off") off.add(r.actorId);
  }
  return off;
}

export async function wantsDigest(userId: string): Promise<boolean> {
  return !(await digestOptOuts([userId])).has(userId);
}
