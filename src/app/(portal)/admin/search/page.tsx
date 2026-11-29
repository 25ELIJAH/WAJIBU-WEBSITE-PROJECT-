import Link from "next/link";
import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { ci } from "@/lib/portal/search";

export const metadata = { title: "Search" };
export const dynamic = "force-dynamic";

const LIMIT = 20;

/** One box to find an organisation, a login, a connection request or an access request. */
export default async function AdminSearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireUser("ADMIN");
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const has = (f: string) => ({ [f]: { contains: q, ...ci } });

  const [orgs, users, conns, requests] = q.length < 2
    ? [[], [], [], []]
    : await Promise.all([
        db.organisation.findMany({ where: { OR: [has("name"), has("country")] }, orderBy: { name: "asc" }, take: LIMIT }),
        db.user.findMany({ where: { OR: [has("name"), has("email")] }, include: { organisation: { select: { name: true } } }, orderBy: { email: "asc" }, take: LIMIT }),
        db.connection.findMany({
          where: { OR: [{ company: has("name") }, { charity: { organisation: has("name") } }] },
          include: { company: { select: { name: true } }, charity: { include: { organisation: { select: { name: true } } } } },
          orderBy: { createdAt: "desc" },
          take: LIMIT,
        }),
        db.accessRequest.findMany({ where: { OR: [has("orgName"), has("email"), has("contactName")] }, orderBy: { createdAt: "desc" }, take: LIMIT }),
      ]);
  const total = orgs.length + users.length + conns.length + requests.length;
  const h = { fontSize: 22, margin: "28px 0 10px" } as const;

  return (
    <main className="pt-main" id="main">
      <p className="pt-eyebrow">Admin</p>
      <h1 className="pt-title">Search</h1>
      <form method="get" className="pt-row" role="search" style={{ marginBottom: 12 }}>
        <label htmlFor="q" className="pt-sr">Search everything</label>
        <input id="q" name="q" type="search" defaultValue={q} placeholder="Organisation, person, email or country" maxLength={80} style={{ flex: "1 1 320px" }} autoFocus />
        <button type="submit" className="pt-btn small dark">Search</button>
      </form>
      {q.length > 0 && q.length < 2 && <p className="pt-hint">Type at least 2 characters.</p>}
      {q.length >= 2 && total === 0 && <div className="pt-empty">Nothing matches &ldquo;{q}&rdquo;.</div>}

      {orgs.length > 0 && (
        <section>
          <h2 style={h}>Organisations</h2>
          <ul style={{ lineHeight: 1.9, paddingLeft: 20 }}>
            {orgs.map((o) => (
              <li key={o.id}><Link href={`/admin/organisations/${o.id}`} style={{ textDecoration: "underline" }}>{o.name}</Link> &ndash; {o.type === "CHARITY" ? "Charity" : "Company"}, {o.country}{o.status !== "APPROVED" ? " (suspended)" : ""}</li>
            ))}
          </ul>
        </section>
      )}
      {users.length > 0 && (
        <section>
          <h2 style={h}>Logins</h2>
          <ul style={{ lineHeight: 1.9, paddingLeft: 20 }}>
            {users.map((u) => (
              <li key={u.id}>{u.name} &lt;{u.email}&gt; &ndash; {u.role === "ADMIN" ? "WAJIBU staff" : u.organisation?.name ?? u.role}{u.active ? "" : " (inactive)"}</li>
            ))}
          </ul>
        </section>
      )}
      {conns.length > 0 && (
        <section>
          <h2 style={h}>Connection requests</h2>
          <ul style={{ lineHeight: 1.9, paddingLeft: 20 }}>
            {conns.map((c) => (
              <li key={c.id}><Link href="/admin/connections" style={{ textDecoration: "underline" }}>{c.company.name} &rarr; {c.charity.organisation.name}</Link> &ndash; {c.status === "NEW" ? "New" : c.status === "IN_PROGRESS" ? "In progress" : "Closed"}, {c.createdAt.toLocaleDateString("en-GB")}</li>
            ))}
          </ul>
        </section>
      )}
      {requests.length > 0 && (
        <section>
          <h2 style={h}>Access requests</h2>
          <ul style={{ lineHeight: 1.9, paddingLeft: 20 }}>
            {requests.map((r) => (
              <li key={r.id}><Link href="/admin/requests" style={{ textDecoration: "underline" }}>{r.orgName}</Link> &ndash; {r.contactName} &lt;{r.email}&gt;, {r.status.toLowerCase()}</li>
            ))}
          </ul>
        </section>
      )}
      {total >= LIMIT && <p className="pt-hint" style={{ marginTop: 16 }}>Showing up to {LIMIT} of each kind. Narrow the search to see others.</p>}
    </main>
  );
}
