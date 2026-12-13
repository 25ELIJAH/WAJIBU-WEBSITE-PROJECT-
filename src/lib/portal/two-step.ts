import "server-only";
import { db } from "./db";
import { secretKey } from "./session";
import { hashRecovery, matchStep, open } from "./totp";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;

type TwoStepUser = { id: string; totpSecret: string; totpLastStep: number; totpRecovery: string };

export const recoveryLeft = (user: { totpRecovery: string }) => user.totpRecovery.split(",").filter(Boolean).length;

/**
 * Checks an authenticator code or a recovery code, and spends it. The attempt is recorded before it is checked, so
 * sending many guesses at once cannot get past the limit.
 */
export async function spendCode(user: TwoStepUser, input: string): Promise<"ok" | "recovery" | "wrong" | "locked"> {
  const attempt = { action: "twostep.failed", detail: user.id };
  await db.auditLog.create({ data: attempt });
  const tries = await db.auditLog.count({ where: { ...attempt, createdAt: { gt: new Date(Date.now() - WINDOW_MS) } } });
  if (tries > MAX_CODE_ATTEMPTS) return "locked";

  let result: "ok" | "recovery" | null = null;
  const secret = open(user.totpSecret, secretKey());
  const step = secret ? matchStep(secret, input, user.totpLastStep) : null;
  if (step !== null) {
    // only one request can move the step forward, so a code works once
    const { count } = await db.user.updateMany({ where: { id: user.id, totpLastStep: { lt: step } }, data: { totpLastStep: step } });
    if (count) result = "ok";
  } else {
    const hashes = user.totpRecovery.split(",").filter(Boolean);
    const used = hashRecovery(input);
    if (hashes.includes(used)) {
      const { count } = await db.user.updateMany({
        where: { id: user.id, totpRecovery: user.totpRecovery },
        data: { totpRecovery: hashes.filter((h) => h !== used).join(",") },
      });
      if (count) result = "recovery";
    }
  }
  if (!result) return "wrong";
  await db.auditLog.deleteMany({ where: attempt });
  return result;
}

/** Turns two-step sign-in off and forgets the secret and recovery codes. */
export const clearTwoStep = (userId: string) =>
  db.user.update({ where: { id: userId }, data: { totpSecret: "", totpEnabledAt: null, totpLastStep: 0, totpRecovery: "" } });
