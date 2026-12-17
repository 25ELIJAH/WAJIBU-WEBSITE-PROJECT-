import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./db";
import { secretKey } from "./session";
import { emailConfigured, sendMail } from "./mail";
import { renderEmail } from "./email-template";
import { OTP_MINUTES, cleanCode, codeMode, digest, newCode, sameDigest } from "./otp";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;
const MAX_SENDS = 5;
const COOKIE = "wajibu_otp";
export const LOCAL_CODE_COOKIE = "wajibu_otp_local";

export type Purpose = "signin" | "enable" | "disable";
type Who = { id: string; email: string; name: string };

const WORDS: Record<Purpose, { heading: string; line: string }> = {
  signin: { heading: "Your sign-in code", line: "Use this code to finish signing in to the WAJIBU Charity Portal." },
  enable: { heading: "Confirm two-step sign-in", line: "Use this code to turn on two-step sign-in for your WAJIBU account." },
  disable: { heading: "Confirm turning it off", line: "Use this code to turn off two-step sign-in for your WAJIBU account." },
};

/**
 * Emails a six digit code from WAJIBU. Only a keyed fingerprint of the code is kept, in a short-lived signed cookie in the
 * browser that asked for it, so nothing about the code is stored on the server. A person can have 5 sent in 15 minutes.
 */
export async function sendCode(user: Who, purpose: Purpose): Promise<"sent" | "limit" | "failed"> {
  const sentRecently = await db.auditLog.count({ where: { action: "twostep.sent", detail: user.id, createdAt: { gt: new Date(Date.now() - WINDOW_MS) } } });
  if (sentRecently >= MAX_SENDS) return "limit";
  await db.auditLog.create({ data: { actorId: user.id, action: "twostep.sent", detail: user.id } });

  const code = newCode();
  const token = await new SignJWT({ u: user.id, p: purpose, h: digest(secretKey(), user.id, purpose, code) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${OTP_MINUTES * 60}s`)
    .sign(secretKey());
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: OTP_MINUTES * 60 });

  if (codeMode(process.env).onScreen) {
    (await cookies()).set(LOCAL_CODE_COOKIE, code, { httpOnly: true, sameSite: "strict", path: "/", maxAge: OTP_MINUTES * 60 });
  }

  const { heading, line } = WORDS[purpose];
  const mail = renderEmail({
    heading,
    paragraphs: [`Hello ${user.name.split(" ")[0]},`, line, `The code works once and lasts ${OTP_MINUTES} minutes.`],
    code,
    note: "If this was not you, do not share the code. Change your password and tell Admin1@wajibu.uk. WAJIBU will never ask you for this code.",
  });
  const delivered = await sendMail({ to: user.email, subject: `${code} is your WAJIBU code`, logAs: "WAJIBU sign-in code", ...mail });
  // Without an email key, local development prints the message in the server window instead of sending it.
  return delivered || codeMode(process.env).onScreen || (!emailConfigured() && process.env.NODE_ENV !== "production") ? "sent" : "failed";
}

/**
 * Checks the code someone typed and spends it. The attempt is recorded before it is checked, so sending many guesses
 * at once cannot get past the limit.
 */
export async function checkCode(user: { id: string }, purpose: Purpose, input: string): Promise<"ok" | "wrong" | "expired" | "locked"> {
  const attempt = { action: "twostep.failed", detail: user.id };
  await db.auditLog.create({ data: attempt });
  const tries = await db.auditLog.count({ where: { ...attempt, createdAt: { gt: new Date(Date.now() - WINDOW_MS) } } });
  if (tries > MAX_CODE_ATTEMPTS) return "locked";

  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return "expired";
  let claim: Record<string, unknown>;
  try {
    claim = (await jwtVerify(token, secretKey())).payload;
  } catch {
    return "expired";
  }
  const code = cleanCode(input);
  if (claim.u !== user.id || claim.p !== purpose || typeof claim.h !== "string" || code.length !== 6) return "wrong";
  if (!sameDigest(claim.h, digest(secretKey(), user.id, purpose, code))) return "wrong";

  (await cookies()).set(COOKIE, "", { path: "/", maxAge: 0 });
  (await cookies()).set(LOCAL_CODE_COOKIE, "", { path: "/", maxAge: 0 });
  // a finished sign-in also clears the count of codes sent, so signing in often is never blocked
  await db.auditLog.deleteMany({ where: { action: { in: ["twostep.failed", "twostep.sent"] }, detail: user.id } });
  return "ok";
}

/** Turns two-step sign-in off. */
export const clearTwoStep = (userId: string) =>
  db.user.update({ where: { id: userId }, data: { totpSecret: "", totpEnabledAt: null, totpLastStep: 0, totpRecovery: "" } });
