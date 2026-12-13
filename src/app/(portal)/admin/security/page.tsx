import { toString as qrSvg } from "qrcode";
import { requireUser, secretKey } from "@/lib/portal/session";
import { open, otpauthUri } from "@/lib/portal/totp";
import { recoveryLeft } from "@/lib/portal/two-step";
import FlashBox from "../FlashBox";
import { cancelTwoStepSetup, confirmTwoStep, replaceRecoveryCodes, startTwoStep, turnOffTwoStep } from "./actions";

export const metadata = { title: "Two-step sign-in" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  password: "Your password is not correct.",
  code: "That code was not accepted. Use the newest code in your app.",
  both: "The password or the code was not accepted.",
  locked: "Too many attempts. Please wait 15 minutes and try again.",
  restart: "Setup has to be started again.",
  on: "Two-step sign-in is already on.",
};
const MESSAGES: Record<string, string> = {
  on: "Two-step sign-in is on. From now on you will be asked for a code after your password.",
  off: "Two-step sign-in is off.",
  codes: "New recovery codes made. The old ones no longer work.",
};

export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ step?: string; error?: string; msg?: string }> }) {
  const user = await requireUser("ADMIN");
  const { step, error, msg } = await searchParams;
  const on = !!user.totpEnabledAt;
  // The key is only shown while setting up, never once two-step sign-in is on
  const secret = !on && step === "confirm" && user.totpSecret ? open(user.totpSecret, secretKey()) : null;

  // Drawn here on the server, so the key is never sent to an outside QR service
  const qr = secret
    ? `data:image/svg+xml;base64,${Buffer.from(await qrSvg(otpauthUri(secret, user.email), { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#072B1E", light: "#ffffff" } })).toString("base64")}`
    : null;

  return (
    <main className="pt-main narrow" id="main">
      <p className="pt-eyebrow">WAJIBU administration</p>
      <h1 className="pt-title">Two-step sign-in</h1>
      <p className="pt-sub">
        Asks for a code from your phone after your password, so a stolen password is not enough to get in. It is{" "}
        <strong>{on ? "on" : "off"}</strong> for your login.
      </p>
      <FlashBox />
      {msg && MESSAGES[msg] && <div className="pt-msg ok" role="status">{MESSAGES[msg]}</div>}
      {error && <div className="pt-msg err" role="alert">{ERRORS[error] ?? "Something went wrong."}</div>}

      {!on && !secret && (
        <form action={startTwoStep} className="pt-card pt-form">
          <p className="pt-hint">You need an authenticator app on your phone, for example Google Authenticator or Microsoft Authenticator.</p>
          <div className="pt-field">
            <label htmlFor="password">Your password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <div><button type="submit" className="pt-btn">Set up two-step sign-in</button></div>
        </form>
      )}

      {secret && (
        <>
          <section className="pt-card" aria-labelledby="add">
            <h3 id="add">1. Add the key to your app</h3>
            <p className="pt-hint" style={{ margin: "8px 0 12px" }}>In the app choose <em>Scan a QR code</em> and point your phone at this square.</p>
            {/* a data URI: nothing for next/image to fetch or resize */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="pt-qr" src={qr!} width={208} height={208} alt="QR code that adds WAJIBU Portal to your authenticator app" />
            <p className="pt-hint" style={{ margin: "14px 0 8px" }}>
              Cannot scan it? Choose <em>Enter a setup key</em>, type any name, and type this key (time-based):
            </p>
            <p className="pt-key">{secret.match(/.{1,4}/g)!.join(" ")}</p>
            <p className="pt-hint" style={{ marginTop: 12 }}>
              Reading this on the phone itself?{" "}
              <a href={otpauthUri(secret, user.email)} style={{ textDecoration: "underline" }}>Open it in the app</a>.
            </p>
          </section>
          <form action={confirmTwoStep} className="pt-card pt-form" style={{ marginTop: 20 }}>
            <h3>2. Enter the code the app shows</h3>
            <div className="pt-field">
              <label htmlFor="code">6-digit code</label>
              <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required />
            </div>
            <div><button type="submit" className="pt-btn">Turn on</button></div>
          </form>
          <form action={cancelTwoStepSetup} style={{ marginTop: 16 }}>
            <button type="submit" className="pt-btn small ghost">Cancel setup</button>
          </form>
        </>
      )}

      {on && (
        <>
          <form action={replaceRecoveryCodes} className="pt-card pt-form">
            <h3>Recovery codes</h3>
            <p className="pt-hint">{recoveryLeft(user)} unused. They get you in if your phone is lost.</p>
            <div className="pt-field">
              <label htmlFor="new-code">Code from your app</label>
              <input id="new-code" name="code" autoComplete="one-time-code" maxLength={40} required />
            </div>
            <div><button type="submit" className="pt-btn small">Make new recovery codes</button></div>
          </form>
          <form action={turnOffTwoStep} className="pt-card pt-form" style={{ marginTop: 20 }}>
            <h3>Turn it off</h3>
            <div className="pt-field">
              <label htmlFor="off-password">Your password</label>
              <input id="off-password" name="password" type="password" autoComplete="current-password" required />
            </div>
            <div className="pt-field">
              <label htmlFor="off-code">Code from your app, or a recovery code</label>
              <input id="off-code" name="code" autoComplete="one-time-code" maxLength={40} required />
            </div>
            <div><button type="submit" className="pt-btn small danger">Turn off two-step sign-in</button></div>
          </form>
        </>
      )}
    </main>
  );
}
