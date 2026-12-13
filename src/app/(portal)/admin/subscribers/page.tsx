import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { removeSubscriber } from "../actions";

export const metadata = { title: "Subscribers" };
export const dynamic = "force-dynamic";

export default async function SubscribersPage() {
  await requireUser("ADMIN");
  const [total, rows] = await Promise.all([db.subscriber.count(), db.subscriber.findMany({ orderBy: { createdAt: "desc" }, take: 500 })]);

  return (
    <main className="pt-main" id="main">
      <p className="pt-eyebrow">WAJIBU administration</p>
      <h1 className="pt-title">Newsletter subscribers</h1>
      <p className="pt-sub">
        {total} {total === 1 ? "address" : "addresses"} signed up on the website. Remove an address when someone asks to unsubscribe.
      </p>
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
