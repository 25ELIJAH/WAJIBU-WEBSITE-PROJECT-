import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { emailConfigured } from "@/lib/portal/mail";
import { removeSubscriber, sendNewsletter } from "../actions";

export const metadata = { title: "Subscribers" };
export const dynamic = "force-dynamic";

const ERR: Record<string, string> = {
  invalid: "Please write a subject and a message, and tick the box to confirm.",
  link: "The link must be a page on the site, like /insights, or a full https:// address.",
  email: "Email is not set up, so nothing was sent.",
  limit: "Three newsletters a day is the limit. Try again tomorrow.",
  none: "There is nobody to send to.",
};

export default async function SubscribersPage({ searchParams }: { searchParams: Promise<{ sent?: string; of?: string; error?: string }> }) {
  await requireUser("ADMIN");
  const sp = await searchParams;
  const [total, rows] = await Promise.all([db.subscriber.count(), db.subscriber.findMany({ orderBy: { createdAt: "desc" }, take: 500 })]);

  return (
    <main className="pt-main" id="main">
      <p className="pt-eyebrow">WAJIBU administration</p>
      <h1 className="pt-title">Newsletter subscribers</h1>
      <p className="pt-sub">
        {total} {total === 1 ? "address" : "addresses"} signed up on the website. Remove an address when someone asks to unsubscribe.
      </p>
      {sp.sent !== undefined && (
        <div className="pt-msg ok" role="status">
          Sent to {Number(sp.sent) || 0} of {Number(sp.of) || 0}.
        </div>
      )}
      {sp.error && (
        <div className="pt-msg err" role="alert">
          {ERR[sp.error] ?? "Something went wrong."}
        </div>
      )}
      {!emailConfigured() && (
        <div className="pt-msg err" role="status">
          Email is not set up here, so a newsletter cannot be sent yet.
        </div>
      )}
      <form action={sendNewsletter} className="pt-card pt-form" style={{ maxWidth: 640, marginBottom: 28 }}>
        <h2>Send a newsletter</h2>
        <div className="pt-field">
          <label htmlFor="subject">Subject</label>
          <input id="subject" name="subject" required minLength={2} maxLength={120} />
        </div>
        <div className="pt-field">
          <label htmlFor="message">Message</label>
          <textarea id="message" name="message" required minLength={2} rows={7} maxLength={4000} />
        </div>
        <div className="pt-field">
          <label htmlFor="linkLabel">Button text (optional)</label>
          <input id="linkLabel" name="linkLabel" maxLength={60} placeholder="Read more" />
        </div>
        <div className="pt-field">
          <label htmlFor="linkPath">Button link (optional)</label>
          <input id="linkPath" name="linkPath" maxLength={300} placeholder="/insights" />
        </div>
        <label className="pt-pick">
          <input type="checkbox" name="confirm" value="yes" required /> Send this to {Math.min(total, 500)} {total === 1 ? "subscriber" : "subscribers"}. It cannot be recalled.
        </label>
        <button type="submit" className="pt-btn dark" disabled={total === 0 || !emailConfigured()}>
          Send newsletter
        </button>
      </form>
      {total > 0 && (
        <p>
          <a className="pt-btn" href="/api/portal/subscribers">
            Download spreadsheet
          </a>
        </p>
      )}
      <div className="pt-tablewrap">
        <table className="pt-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Page</th>
              <th>Date</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.email}</td>
                <td>{r.page || "/"}</td>
                <td>{r.createdAt.toLocaleDateString("en-GB")}</td>
                <td>
                  <form action={removeSubscriber}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className="pt-btn" type="submit">
                      Remove
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4}>No sign-ups yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
