import Link from "next/link";
import { redirect } from "next/navigation";
import AuthSide from "../../AuthSide";
import AuthBrand from "../../AuthBrand";
import { readPendingSignIn } from "@/lib/portal/session";
import { cookies } from "next/headers";
import { codeMode, maskEmail } from "@/lib/portal/otp";
import { LOCAL_CODE_COOKIE } from "@/lib/portal/two-step";
import { resendSignInCode, verifySignInCode } from "../../auth-actions";

export const metadata = { title: "Enter your code" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  wrong: "That code was not accepted. Each code works once.",
  expired: "That code has expired. Send yourself a new one.",
  locked: "Too many attempts. Please wait 15 minutes and try again.",
  limit: "Too many codes sent. Please wait 15 minutes and try again.",
  mail: "We could not send the code. Please try again in a moment.",
};

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ error?: string; sent?: string }> }) {
  const pending = await readPendingSignIn();
  if (!pending) redirect("/login");
  const { error, sent } = await searchParams;
  const localCode = codeMode(process.env).onScreen ? (await cookies()).get(LOCAL_CODE_COOKIE)?.value : undefined;

  return (
    <main className="pt-auth" id="main">
      <AuthSide sky="city" />
      <div className="pt-auth-main">
      <AuthBrand />
        <p className="pt-eyebrow">Two-step sign-in</p>
        <h1 className="pt-title">Check your email</h1>
        <p className="pt-sub">WAJIBU sent a 6-digit code to {maskEmail(pending.user.email)}. It lasts 10 minutes.</p>
        {sent && !error && <div className="pt-msg ok" role="status">A new code is on its way.</div>}
        {error && <div className="pt-msg err" role="alert">{ERRORS[error] ?? ERRORS.wrong}</div>}
        {localCode && <div className="pt-otp-local">Email is not set up on this computer, so your code is shown here:<b>{localCode}</b></div>}
        <form action={verifySignInCode} className="pt-card pt-form">
          <div className="pt-field">
            <label htmlFor="code">Code</label>
            <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={12} required autoFocus />
          </div>
          <button type="submit" className="pt-btn">Continue</button>
        </form>
        <form action={resendSignInCode} style={{ marginTop: 16 }}>
          <button type="submit" className="pt-btn small ghost">Send a new code</button>
        </form>
        <p className="pt-hint" style={{ marginTop: 20 }}>
          <Link href="/login" style={{ textDecoration: "underline" }}>Start again</Link>
        </p>
      </div>
    </main>
  );
}
