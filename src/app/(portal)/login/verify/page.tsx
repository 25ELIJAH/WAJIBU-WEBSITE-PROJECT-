import Link from "next/link";
import { redirect } from "next/navigation";
import CodeForm from "./CodeForm";
import FilmBackground from "./FilmBackground";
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
    <main className="pt-auth otp" id="main">
      <FilmBackground />
      <div className="otp-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="otp-logo" src="/images/wajibu_logo.jpeg" alt="WAJIBU" width={52} height={52} />
        <CodeForm action={verifySignInCode} errors={ERRORS} sentTo={maskEmail(pending.user.email)}>
          {sent && !error && <div className="otp-note" role="status">A new code is on its way.</div>}
          {error && <div className="otp-note bad" role="alert">{ERRORS[error] ?? ERRORS.wrong}</div>}
          {localCode && <div className="otp-local">Test code on this computer<b>{localCode}</b></div>}
        </CodeForm>
        <form action={resendSignInCode} className="otp-links">
          <button type="submit">Send a new code</button>
          <Link href="/login">Start again</Link>
        </form>
      </div>
    </main>
  );
}
