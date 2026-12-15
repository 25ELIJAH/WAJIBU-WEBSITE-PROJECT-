import { requireUser } from "@/lib/portal/session";
import { codeMode, maskEmail } from "@/lib/portal/otp";
import { confirmTwoStep, resendEnableCode, sendTurnOffCode, startTwoStep, turnOffTwoStep } from "./actions";

export const metadata = { title: "Two-step sign-in" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  password: "Your password is not correct.",
  code: "That code was not accepted or has expired. Ask for a new one.",
  both: "The password or the code was not accepted.",
  locked: "Too many attempts. Please wait 15 minutes and try again.",
  limit: "Too many codes sent. Please wait 15 minutes and try again.",
  mail: "We could not send the code. Please try again in a moment.",
  on: "Two-step sign-in is already on.",
};
const MESSAGES: Record<string, string> = {
  on: "Two-step sign-in is on. From now on WAJIBU emails you a code after your password.",
  off: "Two-step sign-in is off.",
  resent: "A new code is on its way.",
  codesent: "A code is on its way. Type it below with your password.",
};

export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ step?: string; error?: string; msg?: string }> }) {
  const user = await requireUser("ADMIN");
  const { step, error, msg } = await searchParams;
  const on = !!user.totpEnabledAt;
  const confirming = !on && step === "confirm";

  if (codeMode(process.env).everyone) {
    return (
      <main className="pt-main narrow" id="main">
        <p className="pt-eyebrow">WAJIBU administration</p>
        <h1 className="pt-title">Two-step sign-in</h1>
        <p className="pt-sub">
          Two-step sign-in is on for everyone. After the password, WAJIBU emails a 6-digit code. Yours goes to {maskEmail(user.email)}.
        </p>
      </main>
    );
  }

  return (
    <main className="pt-main narrow" id="main">
      <p className="pt-eyebrow">WAJIBU administration</p>
      <h1 className="pt-title">Two-step sign-in</h1>
      <p className="pt-sub">
        After your password, WAJIBU emails a 6-digit code to {maskEmail(user.email)}. A stolen password is not enough to get in. It is{" "}
        <strong>{on ? "on" : "off"}</strong> for your login.
      </p>
      {msg && MESSAGES[msg] && <div className="pt-msg ok" role="status">{MESSAGES[msg]}</div>}
      {error && <div className="pt-msg err" role="alert">{ERRORS[error] ?? "Something went wrong."}</div>}

      {!on && !confirming && (
        <form action={startTwoStep} className="pt-card pt-form">
          <p className="pt-hint">We will email you a code to check that your address works.</p>
          <div className="pt-field">
            <label htmlFor="password">Your password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <div><button type="submit" className="pt-btn">Email me a code</button></div>
        </form>
      )}

      {confirming && (
        <>
          <form action={confirmTwoStep} className="pt-card pt-form">
            <h3>Enter the code from your email</h3>
            <div className="pt-field">
              <label htmlFor="code">6-digit code</label>
              <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={12} required />
            </div>
            <div><button type="submit" className="pt-btn">Turn on</button></div>
          </form>
          <form action={resendEnableCode} style={{ marginTop: 16 }}>
            <button type="submit" className="pt-btn small ghost">Send a new code</button>
          </form>
        </>
      )}

      {on && (
        <>
          <form action={sendTurnOffCode} className="pt-card pt-form">
            <h3>Turn it off</h3>
            <p className="pt-hint">First ask for a code. WAJIBU emails it to {maskEmail(user.email)}.</p>
            <div><button type="submit" className="pt-btn small ghost">Email me a code</button></div>
          </form>
          <form action={turnOffTwoStep} className="pt-card pt-form" style={{ marginTop: 20 }}>
            <div className="pt-field">
              <label htmlFor="off-password">Your password</label>
              <input id="off-password" name="password" type="password" autoComplete="current-password" required />
            </div>
            <div className="pt-field">
              <label htmlFor="off-code">Code from your email</label>
              <input id="off-code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={12} required />
            </div>
            <div><button type="submit" className="pt-btn small danger">Turn off two-step sign-in</button></div>
          </form>
        </>
      )}
    </main>
  );
}
