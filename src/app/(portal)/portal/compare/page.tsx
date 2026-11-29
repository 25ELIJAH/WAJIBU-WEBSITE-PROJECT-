import Link from "next/link";
import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { COMPLIANCE_LEVELS, parseSectors } from "@/lib/portal/constants";
import { getSectorLabels } from "@/lib/portal/sectors";
import { removeFromShortlist, requestConnection } from "../actions";

export const metadata = { title: "Compare shortlist" };
export const dynamic = "force-dynamic";

const MAX = 6; // more columns than this stop being comparable on a screen

export default async function ComparePage() {
  const user = await requireUser("COMPANY");
  const labels = await getSectorLabels();

  const rows = await db.shortlist.findMany({
    where: { companyId: user.organisationId!, charity: { published: true, organisation: { status: "APPROVED" } } },
    include: { charity: { include: { organisation: true } } },
    orderBy: { createdAt: "desc" },
  });
  const charities = rows.map((r) => r.charity).slice(0, MAX);

  return (
    <main className="pt-main" id="main">
      <p className="pt-hint" style={{ marginBottom: 16 }}>
        <Link href="/portal" style={{ textDecoration: "underline" }}>&larr; Back to dashboard</Link>
      </p>
      <p className="pt-eyebrow">Shortlist</p>
      <h1 className="pt-title">Compare charities</h1>

      {charities.length < 2 ? (
        <div className="pt-empty">
          Shortlist at least two charities to compare them side by side.{" "}
          <Link href="/portal/directory" style={{ textDecoration: "underline" }}>Browse the Charity Directory</Link>.
        </div>
      ) : (
        <>
          <p className="pt-sub">
            Your shortlisted charities side by side. When you are ready, ask WAJIBU to connect you &ndash; WAJIBU takes over from there.
            {rows.length > MAX && ` Showing the ${MAX} most recently added of ${rows.length}.`}
          </p>
          <div className="pt-tablewrap">
            <table className="pt-table" style={{ minWidth: 220 + charities.length * 220 }}>
              <caption style={{ position: "absolute", left: -9999 }}>Shortlisted charities compared</caption>
              <thead>
                <tr>
                  <th scope="col">&nbsp;</th>
                  {charities.map((c) => (
                    <th key={c.id} scope="col" style={{ textTransform: "none", letterSpacing: 0, fontSize: 16, color: "var(--gd)", whiteSpace: "normal" }}>
                      <Link href={`/portal/charity/${c.id}`} style={{ textDecoration: "underline" }}>{c.organisation.name}</Link>
                      {c.featured && <span className="pt-pill new" style={{ marginLeft: 8 }}>Featured</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Country</th>
                  {charities.map((c) => <td key={c.id}>{c.organisation.country}</td>)}
                </tr>
                <tr>
                  <th scope="row">Sectors</th>
                  {charities.map((c) => (
                    <td key={c.id}>
                      {parseSectors(c.sectors).length ? (
                        <span className="pt-tags">
                          {parseSectors(c.sectors).map((s) => <span key={s} className="pt-tag">{labels[s] ?? s}</span>)}
                        </span>
                      ) : (
                        <span className="pt-hint">Not yet categorised</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Compliance</th>
                  {charities.map((c) => <td key={c.id}>{COMPLIANCE_LEVELS.find((l) => l.value === c.complianceLevel)?.label ?? "Not assessed"}</td>)}
                </tr>
                <tr>
                  <th scope="row">Charity number</th>
                  {charities.map((c) => <td key={c.id}>{c.registeredNumber || <span className="pt-hint">Not provided</span>}</td>)}
                </tr>
                <tr>
                  <th scope="row">About</th>
                  {charities.map((c) => (
                    <td key={c.id} style={{ whiteSpace: "pre-line", lineHeight: 1.6 }}>
                      {c.summary.length > 320 ? `${c.summary.slice(0, 320).trimEnd()}…` : c.summary || <span className="pt-hint">WAJIBU is preparing this profile.</span>}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Next step</th>
                  {charities.map((c) => (
                    <td key={c.id}>
                      <form action={requestConnection} style={{ marginBottom: 8 }}>
                        <input type="hidden" name="charityId" value={c.id} />
                        <button type="submit" className="pt-btn small">Connect me via WAJIBU</button>
                      </form>
                      <form action={removeFromShortlist}>
                        <input type="hidden" name="charityId" value={c.id} />
                        <button type="submit" className="pt-btn small ghost">Remove</button>
                      </form>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
