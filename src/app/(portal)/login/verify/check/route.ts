import { NextResponse } from "next/server";
import { clearPendingSignIn, readPendingSignIn } from "@/lib/portal/session";
import { checkCode } from "@/lib/portal/two-step";
import { finishSignIn } from "@/lib/portal/finish-sign-in";

/**
 * Checks the sign-in code for the animated code boxes, which need the answer before they can show PASSED or FAILED.
 * Same rules as the form action: the code is checked and counted by checkCode, and a session opens only if it is right.
 */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  let sameSite = false;
  try {
    sameSite = !!origin && new URL(origin).host === host;
  } catch {}
  if (!sameSite) return NextResponse.json({ ok: false, error: "wrong" }, { status: 403 });

  const pending = await readPendingSignIn();
  if (!pending) return NextResponse.json({ ok: false, error: "expired" });

  const body: unknown = await request.json().catch(() => null);
  const code = typeof body === "object" && body !== null && "code" in body ? String(body.code) : "";
  const result = await checkCode(pending.user, "signin", code);
  if (result !== "ok") return NextResponse.json({ ok: false, error: result });

  await clearPendingSignIn();
  return NextResponse.json({ ok: true, to: await finishSignIn(pending.user, pending.next) });
}
