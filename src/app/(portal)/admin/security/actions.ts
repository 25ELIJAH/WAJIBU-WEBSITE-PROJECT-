"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/portal/db";
import { createSession, requireUser, secretKey } from "@/lib/portal/session";
import { verifyPassword } from "@/lib/portal/password";
import { audit } from "@/lib/portal/notify";
import { setFlash } from "@/lib/portal/flash";
import { sessionCutoff } from "@/lib/portal/token";
import { hashRecovery, matchStep, newRecoveryCodes, newSecret, open, seal } from "@/lib/portal/totp";
import { clearTwoStep, spendCode } from "@/lib/portal/two-step";

const back = (query: string): never => redirect(`/admin/security?${query}`);
const field = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim().slice(0, 200);

async function showCodes(codes: string[]) {
  await setFlash({
    title: "Your recovery codes. Save them now: they are not shown again.",
    lines: [...codes, "Each code works once, in place of the code from your app."],
  });
}

/** Creates a new secret to add to an authenticator app. Nothing changes at sign-in until a code is confirmed. */
export async function startTwoStep(formData: FormData) {
  const user = await requireUser("ADMIN");
  if (user.totpEnabledAt) back("error=on");
  if (!(await verifyPassword(field(formData, "password"), user.passwordHash))) back("error=password");
  await db.user.update({ where: { id: user.id }, data: { totpSecret: seal(newSecret(), secretKey()) } });
  back("step=confirm");
}

export async function confirmTwoStep(formData: FormData) {
  const user = await requireUser("ADMIN");
  const secret = !user.totpEnabledAt && user.totpSecret ? open(user.totpSecret, secretKey()) : null;
  if (!secret) back("error=restart");
  const step = matchStep(secret!, field(formData, "code"));
  if (step === null) back("step=confirm&error=code");
  const codes = newRecoveryCodes();
  await db.user.update({
    where: { id: user.id },
    data: { totpEnabledAt: new Date(), totpLastStep: step!, totpRecovery: codes.map(hashRecovery).join(","), sessionsValidFrom: sessionCutoff() },
  });
  await createSession(user.id); // other browsers must sign in again, now with a code
  await audit(user.id, "twostep.enabled");
  await showCodes(codes);
  back("msg=on");
}

export async function cancelTwoStepSetup() {
  const user = await requireUser("ADMIN");
  if (!user.totpEnabledAt) await clearTwoStep(user.id);
  back("");
}

export async function turnOffTwoStep(formData: FormData) {
  const user = await requireUser("ADMIN");
  if (!user.totpEnabledAt) back("");
  // the code is checked first: it counts attempts, which also limits password guessing here
  const result = await spendCode(user, field(formData, "code"));
  if (result === "locked") back("error=locked");
  if (result === "wrong" || !(await verifyPassword(field(formData, "password"), user.passwordHash))) back("error=both");
  await clearTwoStep(user.id);
  await audit(user.id, "twostep.disabled");
  back("msg=off");
}

export async function replaceRecoveryCodes(formData: FormData) {
  const user = await requireUser("ADMIN");
  if (!user.totpEnabledAt) back("");
  const result = await spendCode(user, field(formData, "code"));
  if (result === "wrong" || result === "locked") back(`error=${result === "locked" ? "locked" : "code"}`);
  const codes = newRecoveryCodes();
  await db.user.update({ where: { id: user.id }, data: { totpRecovery: codes.map(hashRecovery).join(",") } });
  await audit(user.id, "twostep.recovery_replaced");
  await showCodes(codes);
  back("msg=codes");
}
