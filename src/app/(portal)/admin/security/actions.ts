"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/portal/db";
import { createSession, requireUser } from "@/lib/portal/session";
import { verifyPassword } from "@/lib/portal/password";
import { audit } from "@/lib/portal/notify";
import { sessionCutoff } from "@/lib/portal/token";
import { checkCode, clearTwoStep, sendCode } from "@/lib/portal/two-step";

const back = (query: string): never => redirect(`/admin/security?${query}`);
const field = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim().slice(0, 200);
const problem = (r: "limit" | "failed", next: string) => back(`${next}error=${r === "limit" ? "limit" : "mail"}`);

/** Emails a code to confirm turning two-step sign-in on. Nothing changes at sign-in until the code is entered. */
export async function startTwoStep(formData: FormData) {
  const user = await requireUser("ADMIN");
  if (user.totpEnabledAt) back("error=on");
  if (!(await verifyPassword(field(formData, "password"), user.passwordHash))) back("error=password");
  const sent = await sendCode(user, "enable");
  if (sent !== "sent") problem(sent, "");
  back("step=confirm");
}

export async function resendEnableCode() {
  const user = await requireUser("ADMIN");
  if (user.totpEnabledAt) back("");
  const sent = await sendCode(user, "enable");
  if (sent !== "sent") problem(sent, "step=confirm&");
  back("step=confirm&msg=resent");
}

export async function confirmTwoStep(formData: FormData) {
  const user = await requireUser("ADMIN");
  if (user.totpEnabledAt) back("error=on");
  const result = await checkCode(user, "enable", field(formData, "code"));
  if (result === "locked") back("error=locked");
  if (result !== "ok") back("step=confirm&error=code");
  await db.user.update({ where: { id: user.id }, data: { totpEnabledAt: new Date(), sessionsValidFrom: sessionCutoff() } });
  await createSession(user.id); // other browsers must sign in again, now with a code
  await audit(user.id, "twostep.enabled");
  back("msg=on");
}

export async function sendTurnOffCode() {
  const user = await requireUser("ADMIN");
  if (!user.totpEnabledAt) back("");
  const sent = await sendCode(user, "disable");
  if (sent !== "sent") problem(sent, "");
  back("msg=codesent");
}

export async function turnOffTwoStep(formData: FormData) {
  const user = await requireUser("ADMIN");
  if (!user.totpEnabledAt) back("");
  // the code is checked first: it counts attempts, which also limits password guessing here
  const result = await checkCode(user, "disable", field(formData, "code"));
  if (result === "locked") back("error=locked");
  if (result !== "ok" || !(await verifyPassword(field(formData, "password"), user.passwordHash))) back("error=both");
  await clearTwoStep(user.id);
  await audit(user.id, "twostep.disabled");
  back("msg=off");
}
