"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { wantsDigest } from "@/lib/portal/prefs";

/** Switches the weekly summary email on or off for the signed-in login. */
export async function toggleDigest() {
  const user = await requireUser("ADMIN", "CHARITY", "COMPANY");
  const on = await wantsDigest(user.id);
  await db.auditLog.create({ data: { actorId: user.id, action: on ? "pref.digest_off" : "pref.digest_on", detail: "" } });
  redirect(`/portal/account?saved=${on ? "digestoff" : "digeston"}`);
}
