import { NextResponse, type NextRequest } from "next/server";
import { SEEN_COOKIE, TOUCH_SECONDS, isIdle, lastSeen, readSession, signSeen } from "./lib/portal/idle";

function key() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return new TextEncoder().encode(s);
  return process.env.NODE_ENV === "production" ? null : new TextEncoder().encode("dev-only-secret-change-me-dev-only-secret");
}

function toLogin(req: NextRequest, error?: string) {
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("next", req.nextUrl.pathname);
  if (error) url.searchParams.set("error", error);
  // 303, so a form posted from a timed-out page lands on the sign-in page instead of being posted again.
  const res = NextResponse.redirect(url, req.method === "GET" || req.method === "HEAD" ? 307 : 303);
  if (error) {
    res.cookies.delete("wajibu_session");
    res.cookies.delete(SEEN_COOKIE);
  }
  return res;
}

/**
 * First line of defence for the private portal: no session cookie, no access, and a session left unused for half an
 * hour is ended. Account status and role are verified again server-side on every page and action
 * (src/lib/portal/session.ts).
 */
export async function middleware(req: NextRequest) {
  const token = req.cookies.get("wajibu_session")?.value;
  if (!token) return toLogin(req);

  const k = key();
  const session = k ? await readSession(token, k) : null;
  const now = Math.floor(Date.now() / 1000);
  let last = now;
  if (k && session) {
    last = await lastSeen(session, req.cookies.get(SEEN_COOKIE)?.value, k);
    if (isIdle(last, now)) return toLogin(req, "idle");
  }

  const res = NextResponse.next();
  if (k && session && now - last > TOUCH_SECONDS) {
    res.cookies.set(SEEN_COOKIE, await signSeen(session, k, now), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
    });
  }
  res.headers.set("Cache-Control", "private, no-store");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = { matcher: ["/portal/:path*", "/admin/:path*", "/api/portal/:path*"] };
