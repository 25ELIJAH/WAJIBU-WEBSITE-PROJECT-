import Link from "next/link";
import { redirect } from "next/navigation";
import AuthSide from "../../AuthSide";
import AuthBrand from "../../AuthBrand";
import { readPendingSignIn } from "@/lib/portal/session";
import { verifySignInCode } from "../../auth-actions";

export const metadata = { title: "Enter your code" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  wrong: "That code was not accepted. Codes change every 30 seconds and each one works once.",
  locked: "Too many attempts. Please wait 15 minutes and try again.",
};

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!(await readPendingSignIn())) redirect("/login");
  const { error } = await searchParams;

  return (
    <main className="pt-auth" id="main">
      <AuthSide sky="city" />
      <div className="pt-auth-main">
      <AuthBrand />
        <p className="pt-eyebrow">Two-step sign-in</p>
        <h1 className="pt-title">Enter your code</h1>
        <p className="pt-sub">Open your authenticator app and type the 6-digit code for WAJIBU Portal.</p>
        {error && <div className="pt-msg err" role="alert">{ERRORS[error] ?? ERRORS.wrong}</div>}
        <form action={verifySignInCode} className="pt-card pt-form">
          <div className="pt-field">
            <label htmlFor="code">Code</label>
            <input id="code" name="code" autoComplete="one-time-code" maxLength={40} required autoFocus />
            <span className="pt-hint">Phone not with you? Type one of your recovery codes instead.</span>
          </div>
          <button type="submit" className="pt-btn">Continue</button>
        </form>
        <p className="pt-hint" style={{ marginTop: 20 }}>
          <Link href="/login" style={{ textDecoration: "underline" }}>Start again</Link>
        </p>
      </div>
    </main>
  );
}
