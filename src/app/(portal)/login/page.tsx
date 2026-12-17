import Link from "next/link";
import AuthSide from "../AuthSide";
import AuthBrand from "../AuthBrand";
import PasswordField from "../PasswordField";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/portal/session";
import { login } from "../auth-actions";

export const metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  invalid: "That email and password combination was not recognised.",
  locked: "Too many attempts. Please wait 15 minutes and try again.",
  expired: "That took too long. Please sign in again.",
  idle: "You were signed out after 30 minutes without activity. Please sign in again.",
  mail: "We could not send your sign-in code. Try again, or ask another WAJIBU administrator for help.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string; reset?: string; out?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : "/portal");
  const { error, next, reset, out } = await searchParams;

  return (
    <main className="pt-auth" id="main">
      <AuthSide />
      <div className="pt-auth-main">
      <AuthBrand />
      <h1 className="pt-title">Sign in to your portal</h1>
      <p className="pt-sub">Access is by invitation. WAJIBU issues each approved organisation its login.</p>
      {reset && <div className="pt-msg ok" role="status">Your password has been changed. Please sign in with the new one.</div>}
      {out && <div className="pt-msg ok" role="status">You have been signed out on every device.</div>}
      {error && <div className="pt-msg err" role="alert">{ERRORS[error] ?? ERRORS.invalid}</div>}
      <form action={login} className="pt-form">
        <input type="hidden" name="next" value={next ?? ""} />
        <div className="pt-field">
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" autoComplete="username" placeholder="Email" required />
        </div>
        <PasswordField />
        <button type="submit" className="pt-btn">Sign in</button>
      </form>
      <p className="pt-alt">Not registered yet? <Link href="/request-access">Request access</Link></p>
      <p className="pt-small">
        <Link href="/forgot-password">Forgot your password?</Link>
        <Link href="/help">How it works</Link>
        <a href="mailto:Admin1@wajibu.uk">Email us</a>
      </p>
      </div>
    </main>
  );
}
