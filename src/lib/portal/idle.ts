/**
 * Automatic sign-out after half an hour without activity. Kept free of Node APIs so the middleware can use it.
 * Activity is tracked in its own signed cookie, tied to one session (user + time it was issued), so refreshing it
 * can never extend or bring back the session itself.
 */
import { SignJWT, jwtVerify } from "jose";

export const SEEN_COOKIE = "wajibu_seen";
export const IDLE_SECONDS = 30 * 60;
/** The activity cookie is rewritten at most this often. */
export const TOUCH_SECONDS = 60;

export type SessionClaims = { uid: string; iat: number };

export async function readSession(token: string, key: Uint8Array): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, key);
    return typeof payload.uid === "string" && typeof payload.iat === "number" ? { uid: payload.uid, iat: payload.iat } : null;
  } catch {
    return null;
  }
}

export function signSeen(session: SessionClaims, key: Uint8Array, now: number) {
  return new SignJWT({ seen: session.uid, sid: session.iat, at: now }).setProtectedHeader({ alg: "HS256" }).sign(key);
}

/** When this session was last used, in seconds. Without a valid activity cookie, that is when it began. */
export async function lastSeen(session: SessionClaims, seenToken: string | undefined, key: Uint8Array): Promise<number> {
  if (!seenToken) return session.iat;
  try {
    const { payload } = await jwtVerify(seenToken, key);
    if (payload.seen === session.uid && payload.sid === session.iat && typeof payload.at === "number") return Math.max(payload.at, session.iat);
  } catch {
    /* treated like no cookie */
  }
  return session.iat;
}

export const isIdle = (last: number, now: number) => now - last > IDLE_SECONDS;
