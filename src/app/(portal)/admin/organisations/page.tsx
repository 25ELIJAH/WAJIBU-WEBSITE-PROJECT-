import Link from "next/link";
import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { charityQuality, missingForPublish } from "@/lib/portal/readiness";
import { ORG_STATUS_FILTERS, normaliseOrgStatus, orgExportHref, orgListHref, orgWhere } from "@/lib/portal/search";
import { bulkOrganisations, createOrganisation } from "../actions";
import SelectAll from "./SelectAll";
import FlashBox from "../FlashBox";

export const metadata = { title: "Organisations" };
export const dynamic = "force-dynamic";

export default async function OrganisationsPage({ searchParams }: { searchParams: Promise<{ type?: string; msg?: string; error?: string; q?: string; status?: string; sort?: string; did?: string; n?: string; skipped?: string }> }) {
  await requireUser("ADMIN");
  const { type, msg, error, q: rawQ, status: rawStatus, sort: rawSort, did, n, skipped } = await searchParams;
  const byQuality = rawSort === "quality";
  const sortHref = (s: "quality" | null) => {
    const base = orgListHref({ type: type === "CHARITY" || type === "COMPANY" ? type : null, status: rawStatus, q: (rawQ ?? "").trim().slice(0, 80) });
    return s ? `${base}${base.includes("?") ? "&" : "?"}sort=${s}` : base;
  };
  const here = orgListHref({ type: type === "CHARITY" || type === "COMPANY" ? type : null, status: rawStatus, q: (rawQ ?? "").trim().slice(0, 80) });
  const q = (rawQ ?? "").trim().slice(0, 80);
  const status = normaliseOrgStatus(rawStatus);
  const filter = type === "CHARITY" || type === "COMPANY" ? type : null;

  const orgs = await db.organisation.findMany({
    where: orgWhere({ type: filter, status, q }),
    include: { users: { select: { name: true, email: true, lastLoginAt: true } }, charity: { select: { complianceLevel: true, published: true, featured: true, summary: true, registeredNumber: true, sectors: true, _count: { select: { photos: true } } } } },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });

  const quality = new Map(
    orgs.filter((o) => o.charity).map((o) => [o.id, charityQuality({ summary: o.charity!.summary, registeredNumber: o.charity!.registeredNumber, sectors: o.charity!.sectors, photoCount: o.charity!._count.photos, complianceLevel: o.charity!.complianceLevel }, o.users.length > 0)])
  );
  // lowest quality first, so staff see which profiles to polish next; companies (no score) stay after the charities
  const shown = byQuality ? [...orgs].sort((a, b) => (quality.get(a.id)?.score ?? 101) - (quality.get(b.id)?.score ?? 101) || a.name.localeCompare(b.name)) : orgs;

  // Show at most 200 rows: beyond that the page is slow and hard to scan, so staff narrow it with search or filters.
  const visible = shown.slice(0, 200);

  return (
    <main className="pt-main" id="main">
      <p className="pt-eyebrow">Directory management</p>
      <h1 className="pt-title">Organisations</h1>
      <FlashBox />
      {msg === "deleted" && <div className="pt-msg ok">Organisation deleted.</div>}
      {msg === "bulknone" && <div className="pt-msg info" role="status">Tick at least one organisation first.</div>}
      {msg === "bulk" && (
        <div className="pt-msg ok" role="status">
          Done for {Number(n) || 0} organisation{Number(n) === 1 ? "" : "s"}
          {Number(skipped) > 0 && <> &ndash; {skipped} skipped because the profile is not complete yet (see &ldquo;Needs&rdquo; on each row)</>}.
        </div>
      )}
      {error && <div className="pt-msg err">{error === "email" ? "That administrator email already has an account." : "Please check the details and try again."}</div>}

      <div className="pt-subnav">
        <Link href={orgListHref({ status, q })} className={`pt-chip${!filter ? " on" : ""}`}>All</Link>
        <Link href={orgListHref({ type: "CHARITY", status, q })} className={`pt-chip${filter === "CHARITY" ? " on" : ""}`}>Charities</Link>
        <Link href={orgListHref({ type: "COMPANY", status, q })} className={`pt-chip${filter === "COMPANY" ? " on" : ""}`}>Companies</Link>
        <a href={orgExportHref({ type: filter, status, q })} className="pt-chip" download>Download CSV</a>
      </div>
      {shown.length > visible.length && <p className="pt-hint" style={{ marginBottom: 12 }}>Showing the first {visible.length} of {shown.length} organisations. Use search or the filters to narrow the list.</p>}
      <div className="pt-subnav">
        <Link href={sortHref(null)} className={`pt-chip${!byQuality ? " on" : ""}`}>Sort A&ndash;Z</Link>
        <Link href={sortHref("quality")} className={`pt-chip${byQuality ? " on" : ""}`}>Sort by profile quality (weakest first)</Link>
      </div>
      <div className="pt-subnav">
        <Link href={orgListHref({ type: filter, q })} className={`pt-chip${!status ? " on" : ""}`}>Any status</Link>
        {Object.entries(ORG_STATUS_FILTERS).map(([k, label]) => (
          <Link key={k} href={orgListHref({ type: filter, status: k, q })} className={`pt-chip${status === k ? " on" : ""}`}>{label}</Link>
        ))}
      </div>
      <form method="get" action="/admin/organisations" role="search" className="pt-row" style={{ margin: "0 0 20px" }}>
        {filter && <input type="hidden" name="type" value={filter} />}
        {status && <input type="hidden" name="status" value={status} />}
        <label htmlFor="q" className="pt-hint">Search</label>
        <input id="q" name="q" type="search" defaultValue={q} maxLength={80} placeholder="Name or country" style={{ flex: "1 1 240px" }} />
        <button type="submit" className="pt-btn small dark">Search</button>
        {(q || status) && <Link href={orgListHref({ type: filter })} className="pt-btn small ghost">Clear</Link>}
      </form>

      {orgs.length === 0 ? (
        <div className="pt-empty">{q || status ? "No organisations match those filters." : "No organisations yet. Approve a request or add one below."}</div>
      ) : (
        <form action={bulkOrganisations}>
        <input type="hidden" name="back" value={here} />
        <div className="pt-row" style={{ margin: "0 0 12px", alignItems: "flex-end" }}>
          <div className="pt-field" style={{ flex: "0 1 260px" }}>
            <label htmlFor="bulk">With the ticked organisations</label>
            <select id="bulk" name="bulk" defaultValue="publish">
              <option value="publish">Publish charities (complete drafts only)</option>
              <option value="unpublish">Unpublish charities</option>
              <option value="suspend">Suspend accounts</option>
              <option value="activate">Reactivate accounts</option>
            </select>
          </div>
          <button type="submit" className="pt-btn small dark">Apply</button>
          <SelectAll />
        </div>
        <div className="pt-tablewrap">
          <table className="pt-table">
            <thead>
              <tr><th><span className="pt-sr">Select</span></th><th>Name</th><th>Type</th><th>Country</th><th>Administrator</th><th>Last sign-in</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {visible.map((o) => (
                <tr key={o.id}>
                  <td><input type="checkbox" name="orgId" value={o.id} aria-label={`Select ${o.name}`} style={{ width: 18, height: 18, accentColor: "var(--gd)" }} /></td>
                  <td><strong>{o.name}</strong></td>
                  <td>{o.type === "CHARITY" ? "Charity" : "Company"}</td>
                  <td>{o.country}</td>
                  <td>{o.users[0] ? <>{o.users[0].name}<br /><span className="pt-hint">{o.users[0].email}</span></> : <span className="pt-hint">None</span>}</td>
                  <td>{o.users[0] ? (o.users[0].lastLoginAt ? o.users[0].lastLoginAt.toLocaleDateString("en-GB") : <span className="pt-hint">Never</span>) : <span className="pt-hint">&ndash;</span>}</td>
                  <td>
                    <span className={`pt-pill ${o.status === "APPROVED" ? "ok" : "bad"}`}>{o.status === "APPROVED" ? "Active" : "Suspended"}</span>
                    {o.charity && (
                      <>
                        {" "}<span className={`pt-pill ${o.charity.published ? "ok" : "pending"}`}>{o.charity.published ? "Published" : "Draft"}</span>
                        {" "}<span className="pt-pill" title={quality.get(o.id)?.improve.join("; ") || "Nothing to improve"}>Quality {quality.get(o.id)?.score}/100</span>
                        {o.charity.featured && <> <span className="pt-pill new">Featured</span></>}
                        {!o.charity.published && (() => {
                          const need = missingForPublish({ summary: o.charity.summary, registeredNumber: o.charity.registeredNumber, sectors: o.charity.sectors, photoCount: o.charity._count.photos }, o.users.length > 0);
                          const pct = Math.round(((5 - need.length) / 5) * 100);
                          return <div className="pt-hint" style={{ marginTop: 4 }}>{pct}% complete · {need.length ? `Needs: ${need.join(", ")}` : "Ready to publish"}</div>;
                        })()}
                      </>
                    )}
                  </td>
                  <td><Link href={`/admin/organisations/${o.id}`} className="pt-btn small dark">Manage</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </form>
      )}

      <details className="pt-card" style={{ marginTop: 32 }}>
        <summary style={{ cursor: "pointer", fontWeight: 600, color: "var(--gd)" }}>Add an organisation directly</summary>
        <form action={createOrganisation} className="pt-form" style={{ marginTop: 18 }}>
          <div className="pt-grid cols2">
            <div className="pt-field">
              <label htmlFor="new-type">Type</label>
              <select id="new-type" name="type" defaultValue="CHARITY"><option value="CHARITY">Charity</option><option value="COMPANY">Company</option></select>
            </div>
            <div className="pt-field"><label htmlFor="new-name">Organisation name</label><input id="new-name" name="name" required /></div>
            <div className="pt-field"><label htmlFor="new-country">Country</label><input id="new-country" name="country" required /></div>
            <div className="pt-field"><label htmlFor="new-number">Registered charity number (charities)</label><input id="new-number" name="registeredNumber" /></div>
            <div className="pt-field"><label htmlFor="new-admin-name">Administrator name</label><input id="new-admin-name" name="adminName" required /></div>
            <div className="pt-field"><label htmlFor="new-admin-email">Administrator email</label><input id="new-admin-email" name="adminEmail" type="email" required /></div>
          </div>
          <div><button type="submit" className="pt-btn">Create organisation &amp; administrator</button></div>
        </form>
      </details>
    </main>
  );
}
