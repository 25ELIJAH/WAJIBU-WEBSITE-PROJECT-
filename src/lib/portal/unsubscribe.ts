import { createHmac, timingSafeEqual } from "node:crypto";

// A signed link, so only the owner of an address can remove it and nothing has to be stored.
const secret = () => process.env.SESSION_SECRET ?? "local-development-only";
export const unsubscribeToken = (email: string) => createHmac("sha256", secret()).update(`unsub:${email.trim().toLowerCase()}`).digest("base64url");

export function validUnsubscribe(email: string, token: string): boolean {
  const want = Buffer.from(unsubscribeToken(email));
  const got = Buffer.from(token);
  return want.length === got.length && timingSafeEqual(want, got);
}

export const unsubscribePath = (email: string) => `/unsubscribe?e=${encodeURIComponent(email)}&t=${unsubscribeToken(email)}`;
