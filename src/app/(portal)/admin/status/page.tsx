import { requireUser } from "@/lib/portal/session";
import { db } from "@/lib/portal/db";
import { allRequiredOk, statusChecks } from "@/lib/portal/status";
import { sendTestEmail } from "../actions";
import FlashBox from "../FlashBox";

export const metadata = { title: "System status" };
export const dynamic = "force-dynamic";

const MSG: Record<string, { cls: string; text: string }> = {
  sent: { cls: "ok", text: "Test email sent. Check your inbox (and spam folder)." },
  off: { cls: "info", text: "Email is not configured yet, so nothing was sent. Add RESEND_API_KEY first." },
  failed: { cls: "err", text: "Sending failed. See Activity → Email problems for the status Resend returned." },
  limit: { cls: "info", text: "You have sent several test emails this hour. Please wait a little." },
};

export default async function StatusPage({ searchParams }: { searchParams: Promise<{ test?: string }> }) {
  const user = await requireUser("ADMIN");
  const { test } = await searchParams;

  let dbOk = true;
  try {
    await db.$queryRaw`SELECT 1`;
  } catch {
    dbOk = false;
  }
  const checks = statusChecks(process.env, dbOk);
  const week = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [mailFailures, lastDigest, lastBackup, lastTest] = await Promise.all([
    db.auditLog.count({ where: { action: "mail.failed", createdAt: { gte: week } } }),
    db.auditLog.findFirst({ where: { action: "digest.sent" }, orderBy: { createdAt: "desc" } }),
    db.auditLog.findFirst({ where: { action: "backup.export" }, orderBy: { createdAt: "desc" } }),
    db.auditLog.findFirst({ where: { action: "mail.test" }, orderBy: { createdAt: "desc" } }),
  ]);
  const when = (d?: Date | null) => (d ? d.toLocaleString("en-GB") : "never");
  const m = test ? MSG[test] : undefined;

  return (
    <main className="pt-main" id="main">
      <p className="pt-eyebrow">Oversight</p>
      <h1 className="pt-title">System status</h1>
      <p className="pt-sub">
        {allRequiredOk(checks) ? "Everything the portal needs is set up." : "Something the portal needs is not set up yet. Items marked Required are listed first."} This page only
        shows yes or no &ndash; never a password or key.
      </p>
      <FlashBox />
      {m && <div className={`pt-msg ${m.cls}`} role="status">{m.text}</div>}

      <div className="pt-tablewrap">
        <table className="pt-table">
          <thead><tr><th>Check</th><th>Result</th><th>What it means</th></tr></thead>
          <tbody>
            {[...checks].sort((a, b) => Number(b.required) - Number(a.required)).map((c) => (
              <tr key={c.id}>
                <td><strong>{c.label}</strong>{c.required && <span className="pt-hint"> &middot; Required</span>}</td>
                <td><span className={`pt-pill ${c.ok ? "ok" : c.required ? "bad" : "pending"}`}>{c.ok ? "OK" : c.required ? "Missing" : "Not set"}</span></td>
                <td className="pt-hint" style={{ whiteSpace: "normal" }}>{c.ok ? "" : c.hint}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pt-grid cols2" style={{ marginTop: 24 }}>
        <section className="pt-card">
          <h3>Recent activity</h3>
          <dl className="pt-dl" style={{ marginTop: 12 }}>
            <dt>Email failures this week</dt><dd>{mailFailures}</dd>
            <dt>Last digest email sent</dt><dd>{when(lastDigest?.createdAt)}</dd>
            <dt>Last test email</dt><dd>{when(lastTest?.createdAt)}</dd>
            <dt>Last data backup</dt><dd>{when(lastBackup?.createdAt)}</dd>
          </dl>
        </section>
        <section className="pt-card">
          <h3>Send a test email</h3>
          <p className="pt-hint" style={{ margin: "8px 0 14px" }}>Sends one short message to your own sign-in address ({user.email}) to prove email works end to end.</p>
          <form action={sendTestEmail}><button type="submit" className="pt-btn small">Send test email to me</button></form>
        </section>
      </div>
    </main>
  );
}
