import Link from "next/link";
import { requireUserAllowPasswordChange } from "@/lib/portal/session";
import { db } from "@/lib/portal/db";
import { companyCompleteness } from "@/lib/portal/readiness";
import Meter from "../../Meter";
import { changePassword, signOutEverywhere } from "../../auth-actions";
import { requestDeletion, updateCompanyProfile } from "../actions";
import { toggleDigest } from "../prefs-actions";
import { wantsDigest } from "@/lib/portal/prefs";

export const metadata = { title: "Account" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  missing: "Please fill in every field.",
  mismatch: "The new passwords do not match.",
  weak: "Use at least 12 characters with upper-case, lower-case and a number.",
  leaked: "That password has appeared in a data leak on another website, so it is not safe. Please choose a different one.",
  current: "Your current password is not correct.",
  same: "Choose a password different from the current one.",
};

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ first?: string; error?: string; deletion?: string; saved?: string }> }) {
  const user = await requireUserAllowPasswordChange();
  const { first, error, deletion, saved } = await searchParams;
  const forced = user.mustChangePassword || first;
  const pendingDeletion =
    user.organisationId && !forced
      ? await db.deletionRequest.findFirst({ where: { organisationId: user.organisationId, status: "PENDING" } })
      : null;

  const company =
    user.role === "COMPANY" && user.organisationId && !forced
      ? await db.companyProfile.findUnique({ where: { organisationId: user.organisationId } })
      : null;

  const digestOn = forced ? true : await wantsDigest(user.id);

  return (
    <main className="pt-main narrow" id="main">
      <p className="pt-eyebrow">{user.organisation?.name ?? "WAJIBU"}</p>
      <h1 className="pt-title">{forced ? "Choose a new password" : "Your account"}</h1>
      <p className="pt-sub">
        Signed in as <strong>{user.name}</strong> ({user.email}).
        {forced && " For security you must set your own password before continuing."}
      </p>
      {error && <div className="pt-msg err" role="alert">{ERRORS[error] ?? "Something went wrong."}</div>}
      <form action={changePassword} className="pt-card pt-form">
        <div className="pt-field">
          <label htmlFor="current">Current password</label>
          <input id="current" name="current" type="password" autoComplete="current-password" required />
        </div>
        <div className="pt-field">
          <label htmlFor="next">New password</label>
          <input id="next" name="next" type="password" autoComplete="new-password" required minLength={10} />
          <span className="pt-hint">At least 12 characters, with upper-case, lower-case and a number.</span>
        </div>
        <div className="pt-field">
          <label htmlFor="confirm">Confirm new password</label>
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={10} />
        </div>
        <button type="submit" className="pt-btn">Update password</button>
      </form>

      {!forced && user.role === "ADMIN" && (
        <section className="pt-card" style={{ marginTop: 20 }} aria-labelledby="twostep">
          <h3 id="twostep">Two-step sign-in</h3>
          <p className="pt-hint" style={{ margin: "8px 0 14px" }}>
            <strong>{user.totpEnabledAt ? "On" : "Off"}.</strong> WAJIBU emails you a code after your password.
          </p>
          <Link href="/admin/security" className="pt-btn small ghost">{user.totpEnabledAt ? "Manage" : "Set it up"}</Link>
        </section>
      )}

      {!forced && user.role !== "ADMIN" && (
        <section className="pt-card" style={{ marginTop: 20 }} aria-labelledby="mydata">
          <h3 id="mydata">Your data</h3>
          <p className="pt-hint" style={{ margin: "8px 0 14px" }}>
            Get a copy of what the portal holds about your organisation and login, or read{" "}
            <Link href="/data-and-privacy" style={{ textDecoration: "underline" }}>how we look after it</Link>.
          </p>
          <a href="/api/portal/my-data" className="pt-btn small ghost" download>Download my data</a>
        </section>
      )}

      {!forced && (
        <section className="pt-card" style={{ marginTop: 20 }} aria-labelledby="emailprefs">
          <h3 id="emailprefs">Email</h3>
          <p className="pt-hint" style={{ margin: "8px 0 14px" }}>
            Weekly summary: <strong>{digestOn ? "on" : "off"}</strong>. It is only sent when there is something to report. Emails about your password and connection requests are always sent.
          </p>
          <form action={toggleDigest}>
            <button type="submit" className="pt-btn small ghost">{digestOn ? "Turn the weekly summary off" : "Turn the weekly summary on"}</button>
          </form>
        </section>
      )}

      {!forced && (
        <section className="pt-card" style={{ marginTop: 20 }} aria-labelledby="sess">
          <h3 id="sess">Where you are signed in</h3>
          <p className="pt-hint" style={{ margin: "8px 0 14px" }}>
            Used a shared computer, or lost a device? This signs you out everywhere, including here. Sign-ins last 8 hours.
          </p>
          <form action={signOutEverywhere}><button type="submit" className="pt-btn small ghost">Sign out on all devices</button></form>
        </section>
      )}

      {user.role === "COMPANY" && !forced && (
        <section className="pt-card" style={{ marginTop: 20 }} aria-labelledby="prof">
          <h3 id="prof">Your company profile</h3>
          <p className="pt-hint" style={{ margin: "8px 0 14px" }}>
            Private to your company and WAJIBU. Tell us your industry and the causes you care about. WAJIBU uses this to suggest suitable charities.
          </p>
          <div style={{ marginBottom: 14 }}><Meter c={companyCompleteness(company, true)} label="Your profile" /></div>
          {saved && <div className="pt-msg ok" role="status">{saved === "digestoff" ? "Weekly summary turned off." : saved === "digeston" ? "Weekly summary turned on." : "Saved."}</div>}
          <form action={updateCompanyProfile} className="pt-form">
            <div className="pt-field">
              <label htmlFor="industry">Industry</label>
              <input id="industry" name="industry" maxLength={160} defaultValue={company?.industry ?? ""} />
            </div>
            <div className="pt-field">
              <label htmlFor="values">Values &amp; priorities</label>
              <textarea id="values" name="values" maxLength={4000} defaultValue={company?.values ?? ""} />
            </div>
            <div><button type="submit" className="pt-btn">Save profile</button></div>
          </form>
        </section>
      )}

      {user.organisationId && !forced && (
        <section className="pt-card" style={{ marginTop: 20 }} aria-labelledby="del">
          <h3 id="del">Close your account</h3>
          {pendingDeletion || deletion ? (
            <div className="pt-msg info" style={{ margin: "12px 0 0" }} role="status">
              Your deletion request has been sent to WAJIBU. We will review it and be in touch.
            </div>
          ) : (
            <>
              <p className="pt-hint" style={{ margin: "8px 0 14px" }}>
                Accounts can only be deleted by WAJIBU. Send a request and we will review it and contact you.
              </p>
              <form action={requestDeletion} className="pt-form">
                <div className="pt-field">
                  <label htmlFor="reason">Reason (optional)</label>
                  <textarea id="reason" name="reason" maxLength={1000} />
                </div>
                <div><button type="submit" className="pt-btn ghost">Request account deletion</button></div>
              </form>
            </>
          )}
        </section>
      )}
    </main>
  );
}
