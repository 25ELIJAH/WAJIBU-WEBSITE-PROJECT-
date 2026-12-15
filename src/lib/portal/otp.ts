import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

/**
 * When the emailed code is asked for. Once email is set up, everyone gets one at every sign-in. Without an email key on a
 * developer's own computer (local database, not on Vercel) the code is shown on the page so sign-in can be tried.
 * SIGNIN_CODE=off goes back to asking only the people who turned it on.
 */
export function codeMode(env: Record<string, string | undefined>) {
  if (env.SIGNIN_CODE === "off") return { everyone: false, onScreen: false };
  const configured = !!env.RESEND_API_KEY;
  const onScreen = !configured && !env.VERCEL && (env.DATABASE_URL ?? "").startsWith("file:");
  return { everyone: configured || onScreen, onScreen };
}

/** How long an emailed code works. */
export const OTP_MINUTES = 10;

/** A fresh six digit code. */
export const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

/** What someone types may include spaces or dashes: keep the digits only. */
export const cleanCode = (input: string) => input.replace(/\D/g, "").slice(0, 6);

/** A keyed fingerprint of the code, tied to the person and the purpose, so a code for one thing opens nothing else. */
export const digest = (key: Uint8Array, userId: string, purpose: string, code: string) =>
  createHmac("sha256", key).update(`${userId}:${purpose}:${code}`).digest("base64url");

export function sameDigest(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** ab•••@gmail.com, so the page can say where the code went without printing the whole address. */
export function maskEmail(email: string): string {
  const [name = "", domain = ""] = email.split("@");
  return `${name.slice(0, 2)}${"•".repeat(Math.max(3, name.length - 2))}@${domain}`;
}
