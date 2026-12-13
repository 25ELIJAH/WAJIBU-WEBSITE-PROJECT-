import Link from "next/link";
import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { parseSectors } from "@/lib/portal/constants";
import { getSectorLabels } from "@/lib/portal/sectors";
import { suggest } from "@/lib/portal/matching";
import { updateConnection } from "../actions";

export const metadata = { title: "Connections" };
export const dynamic = "force-dynamic";

const LABEL: Record<string, string> = { NEW: "New", IN_PROGRESS: "In progress", CLOSED: "Closed" };

/** A person's name and a mailto link, or a plain note when the organisation has no login yet. */
function Contact({ person }: { person?: { name: string; email: string } }) {
  if (!person) return <span className="pt-hint">No administrator assigned</span>;
  return (
    <>
      {person.name} &ndash; <a href={`mailto:${person.email}`} style={{ textDecoration: "underline" }}>{person.email}</a>
    </>
  );
}

export default async function ConnectionsPage({ searchParams }: { searchParams: Promise<{ status?: string; msg?: string; n?: string }> }) {
  await requireUser("ADMIN");
  const { status, msg, n: rawN } = await searchParams;
  // Newest first, 50 at a time: a page of hundreds of cards is slow to load and hard to scan.
  const shown = Math.min(200, Math.max(50, Math.round((Number(rawN) || 50) / 50) * 50));
  const filter = status && LABEL[status] ? status : null;

  const total = await db.connection.count({ where: filter ? { status: filter } : {} });
  const rows = await db.connection.findMany({
    where: filter ? { status: filter } : {},
    include: {
      events: { orderBy: { createdAt: "asc" } },
      company: { include: { company: true, users: { select: { name: true, email: true }, orderBy: { createdAt: "asc" }, take: 1 } } },
      charity: { include: { organisation: { include: { users: { select: { name: true, email: true }, orderBy: { createdAt: "asc" }, take: 1 } } } } },
    },
    orderBy: { createdAt: "desc" },
    take: shown,
  });

  // Other charities that fit each open request, from the company's own priorities (same matching as its dashboard)
  const labels = await getSectorLabels();
  const open = rows.filter((r) => r.status !== "CLOSED");
  const [pool, existing] = open.length
    ? await Promise.all([
        db.charityProfile.findMany({
          where: { published: true, organisation: { status: "APPROVED" } },
          include: { organisation: true },
          orderBy: [{ featured: "desc" }, { complianceLevel: "desc" }, { organisation: { name: "asc" } }],
        }),
        db.connection.findMany({ where: { companyId: { in: open.map((r) => r.companyId) } }, select: { companyId: true, charityId: true } }),
      ])
    : [[], []];
  const candidates = pool.map((c) => ({ id: c.id, name: c.organisation.name, text: `${c.organisation.name} ${c.summary}`, sectorLabels: parseSectors(c.sectors).map((k) => labels[k] ?? k) }));
  const nameById = new Map(candidates.map((c) => [c.id, c.name]));
  // Group once, and work out each company's suggestions only once (a company may have many open requests).
  const takenBy = new Map<string, Set<string>>();
  for (const e of existing) (takenBy.get(e.companyId) ?? takenBy.set(e.companyId, new Set()).get(e.companyId)!).add(e.charityId);
  const fitsCache = new Map<string, ReturnType<typeof suggest>>();
  const alsoFits = (r: (typeof rows)[number]) => {
    const cached = fitsCache.get(r.companyId);
    if (cached) return cached;
    const text = r.company.company?.values?.trim() || r.company.company?.industry || "";
    const taken = takenBy.get(r.companyId);
    const result = suggest(text, taken ? candidates.filter((c) => !taken.has(c.id)) : candidates, 3);
    fitsCache.set(r.companyId, result);
    return result;
  };

  return (
    <main className="pt-main" id="main">
      <p className="pt-eyebrow">Matching</p>
      <h1 className="pt-title">Connection requests</h1>
      <p className="pt-sub">A company selected a charity &ndash; WAJIBU takes over. Update the status as you progress.</p>
      {msg === "saved" && <div className="pt-msg ok">Saved.</div>}

      <div className="pt-subnav">
        <Link href="/admin/connections" className={`pt-chip${!filter ? " on" : ""}`}>All</Link>
        {Object.entries(LABEL).map(([k, v]) => (
          <Link key={k} href={`/admin/connections?status=${k}`} className={`pt-chip${filter === k ? " on" : ""}`}>{v}</Link>
        ))}
      </div>

      {total > rows.length && <p className="pt-hint" style={{ marginBottom: 12 }}>Showing the newest {rows.length} of {total} requests.</p>}
      {rows.length === 0 ? (
        <div className="pt-empty">No connection requests{filter ? " with this status" : " yet"}.</div>
      ) : (
        <div className="pt-grid">
          {rows.map((r) => (
            <section key={r.id} className="pt-card">
              <div className="pt-row" style={{ justifyContent: "space-between" }}>
                <h3 style={{ fontSize: 20 }}>
                  {r.company.name} <span style={{ color: "var(--gold)" }}>→</span>{" "}
                  <Link href={`/admin/organisations/${r.charity.organisationId}`} style={{ textDecoration: "underline" }}>{r.charity.organisation.name}</Link>
                </h3>
                <span className={`pt-pill ${r.status === "NEW" ? "new" : r.status === "CLOSED" ? "" : "ok"}`}>{LABEL[r.status]}</span>
              </div>
              <p className="pt-country" style={{ margin: "4px 0 10px" }}>
                {r.company.country} → {r.charity.organisation.country} · requested {r.createdAt.toLocaleString("en-GB")}
              </p>
              {r.note && <p style={{ margin: "0 0 12px", fontSize: 14 }}><strong>Company note:</strong> {r.note}</p>}
              <dl className="pt-dl" style={{ margin: "0 0 14px" }}>
                <dt>Company contact</dt>
                <dd><Contact person={r.company.users[0]} /></dd>
                <dt>Charity contact</dt>
                <dd><Contact person={r.charity.organisation.users[0]} /></dd>
                {(r.company.company?.industry || r.company.company?.values) && (
                  <>
                    <dt>Company priorities</dt>
                    <dd style={{ whiteSpace: "pre-line" }}>
                      {r.company.company?.industry && <strong>{r.company.company.industry}. </strong>}
                      {r.company.company?.values}
                    </dd>
                  </>
                )}
                {r.status !== "CLOSED" && (() => {
                  const more = alsoFits(r);
                  return more.length > 0 ? (
                    <>
                      <dt>Also fits this company</dt>
                      <dd>
                        {more.map((m, i) => (
                          <span key={m.id}>
                            {i > 0 && <br />}
                            <Link href={`/portal/charity/${m.id}`} style={{ textDecoration: "underline" }}>{nameById.get(m.id)}</Link>
                            <span className="pt-hint"> &ndash; {m.because.join(", ")}</span>
                          </span>
                        ))}
                      </dd>
                    </>
                  ) : null;
                })()}
              </dl>
              <details className="pt-history">
                <summary>History ({r.events.length + 1})</summary>
                <ol>
                  <li>
                    <time dateTime={r.createdAt.toISOString()}>{r.createdAt.toLocaleString("en-GB")}</time>
                    Requested by {r.company.name}
                  </li>
                  {r.events.map((e) => (
                    <li key={e.id}>
                      <time dateTime={e.createdAt.toISOString()}>{e.createdAt.toLocaleString("en-GB")} · {e.actorName}</time>
                      {e.kind === "STATUS" ? `Status changed to ${LABEL[e.text] ?? e.text}` : e.text ? `Note: ${e.text}` : "Note cleared"}
                    </li>
                  ))}
                </ol>
              </details>
              <form action={updateConnection} className="pt-form">
                <input type="hidden" name="connectionId" value={r.id} />
                <div className="pt-grid cols2">
                  <div className="pt-field">
                    <label htmlFor={`status-${r.id}`}>Status</label>
                    <select id={`status-${r.id}`} name="status" defaultValue={r.status}>
                      <option value="NEW">New</option>
                      <option value="IN_PROGRESS">In progress</option>
                      <option value="CLOSED">Closed</option>
                    </select>
                  </div>
                  <div className="pt-field">
                    <label htmlFor={`note-${r.id}`}>WAJIBU internal note</label>
                    <input id={`note-${r.id}`} name="adminNote" defaultValue={r.adminNote} maxLength={2000} />
                  </div>
                </div>
                <div><button type="submit" className="pt-btn small">Update</button></div>
              </form>
            </section>
          ))}
        </div>
      )}
      {total > rows.length && shown < 200 && (
        <p style={{ marginTop: 20 }}>
          <Link href={`/admin/connections?${filter ? `status=${filter}&` : ""}n=${shown + 50}`} className="pt-btn small ghost">Show 50 more</Link>
        </p>
      )}
    </main>
  );
}
