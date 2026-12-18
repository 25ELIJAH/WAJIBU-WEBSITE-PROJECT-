import Link from "next/link";
import AuthSlider from "./AuthSlider";
import PasswordField from "./PasswordField";
import { login } from "./auth-actions";
import { submitRequest } from "./request-access/actions";

const LOGIN_ERRORS: Record<string, string> = {
  invalid: "That email and password combination was not recognised.",
  locked: "Too many attempts. Please wait 15 minutes and try again.",
  expired: "That took too long. Please sign in again.",
  idle: "You were signed out after 30 minutes without activity. Please sign in again.",
  mail: "We could not send your sign-in code. Try again, or ask another WAJIBU administrator for help.",
};

export type AuthParams = {
  initial: "login" | "request";
  login?: { error?: string; next?: string; reset?: string; out?: string };
  request?: { sent?: string; error?: string };
};

/** The sign-in and request-access card, with the London sky behind it. Both forms are on the page; the panel slides between them. */
export default function AuthPage({ initial, login: l = {}, request: r = {} }: AuthParams) {
  const loginBody = (
    <>
      {l.reset && <div className="pt-msg ok" role="status">Your password has been changed. Please sign in with the new one.</div>}
      {l.out && <div className="pt-msg ok" role="status">You have been signed out on every device.</div>}
      {l.error && <div className="pt-msg err" role="alert">{LOGIN_ERRORS[l.error] ?? LOGIN_ERRORS.invalid}</div>}
      <form action={login} className="pt-form">
        <input type="hidden" name="next" value={l.next ?? ""} />
        <div className="pt-field">
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" autoComplete="username" placeholder="Email" required />
        </div>
        <PasswordField />
        <button type="submit" className="pt-btn">Sign in</button>
      </form>
      <p className="pt-small">
        <Link href="/forgot-password">Forgot your password?</Link>
        <Link href="/help">How it works</Link>
        <a href="mailto:Admin1@wajibu.uk">Email us</a>
      </p>
    </>
  );

  const requestBody = r.sent ? (
    <div className="pt-msg ok" role="status">
      Thank you, your request has been received. WAJIBU will contact you on the email address provided.
    </div>
  ) : (
    <>
      {r.error && (
        <div className="pt-msg err" role="alert">
          {r.error === "many"
            ? "We already have several requests from this email address, or are receiving a lot of requests right now. Please wait for WAJIBU to reply or try again later, or email Admin1@wajibu.uk."
            : "Please check the form and try again."}
        </div>
      )}
      <form action={submitRequest} className="pt-form">
        <div className="pt-row2">
          <div className="pt-field">
            <label htmlFor="rq-type">We are a</label>
            <select id="rq-type" name="type" required defaultValue="CHARITY">
              <option value="CHARITY">Charity</option>
              <option value="COMPANY">Company</option>
            </select>
          </div>
          <div className="pt-field">
            <label htmlFor="rq-country">Country</label>
            <input id="rq-country" name="country" required maxLength={80} />
          </div>
        </div>
        <div className="pt-row2">
          <div className="pt-field">
            <label htmlFor="rq-org">Organisation name</label>
            <input id="rq-org" name="orgName" required maxLength={160} />
          </div>
          <div className="pt-field">
            <label htmlFor="rq-reg">Registered number</label>
            <input id="rq-reg" name="registeredNumber" maxLength={60} />
          </div>
        </div>
        <div className="pt-row2">
          <div className="pt-field">
            <label htmlFor="rq-name">Contact name</label>
            <input id="rq-name" name="contactName" required maxLength={120} autoComplete="name" />
          </div>
          <div className="pt-field">
            <label htmlFor="rq-phone">Phone (optional)</label>
            <input id="rq-phone" name="phone" type="tel" maxLength={40} autoComplete="tel" />
          </div>
        </div>
        <div className="pt-field">
          <label htmlFor="rq-email">Contact email</label>
          <input id="rq-email" name="email" type="email" required maxLength={200} autoComplete="email" />
        </div>
        <div className="pt-field">
          <label htmlFor="rq-msg">Anything else we should know?</label>
          <textarea id="rq-msg" name="message" maxLength={2000} rows={1} />
        </div>
        {/* honeypot */}
        <div aria-hidden="true" style={{ position: "absolute", left: "-9999px" }}>
          <label htmlFor="rq-website">Leave this field empty</label>
          <input id="rq-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <button type="submit" className="pt-btn">Send request</button>
      </form>
    </>
  );

  const sky = "city-dusk";
  return (
    <main className="pt-auth pt-auth-slide" id="main" style={{ "--sky": `url(/images/sky/${sky}.jpg)`, "--sky-blur": `url(/images/sky/${sky}-blur.jpg)` } as React.CSSProperties}>
      <div className="pt-auth-bg" aria-hidden="true" />
      <AuthSlider initial={initial} loginBody={loginBody} requestBody={requestBody} />
    </main>
  );
}
