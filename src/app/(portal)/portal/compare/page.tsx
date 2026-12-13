import Link from "next/link";
import PrintButton from "../../PrintButton";
import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { COMPLIANCE_LEVELS, parseSectors } from "@/lib/portal/constants";
import { getSectorLabels } from "@/lib/portal/sectors";
import { addToShortlist, removeFromShortlist, requestConnection } from "../actions";

export const metadata = { title: "Compare charities" };
export const dynamic = "force-dynamic";

const MAX = 6; // more columns than this stop being comparable on a screen
const live = { published: true, organisation: { status: "APPROVED" } } as const;

/**
 * Compares charities side by side. With `?charityId=…` repeated (ticked in the directory) it compares exactly
 * those; with none it compares the company's whole shortlist.
 */
export default async function ComparePage({ searchParams }: { searchParams: Promise<{ charityId?: string | string[] }> }) {
  const user = await requireUser("COMPANY");
  const labels = await getSectorLabels();
  const sp = await searchParams;

  const picked = [...new Set([sp.charityId ?? []].flat().filter((s) => /^[a-z0-9]{20,30}$/.test(s)))].slice(0, MAX);
  const shortlistRows = await db.shortlist.findMany({
    where: { companyId: user.organisationId!, charity: live },
    include: { charity: { include: { organisation: true } } },
    orderBy: { createdAt: "desc" },
  });
  const shortlisted = new Set(shortlistRows.map((r) => r.charityId));
  const myNotes = new Map(shortlistRows.filter((r) => r.note).map((r) => [r.charityId, r.note]));

  let charities;
  let total = shortlistRows.length;
  if (picked.length > 0) {
    const found = await db.charityProfile.findMany({ where: { id: { in: picked }, ...live }, include: { organisation: true } });
    charities = picked.map((id) => found.find((c) => c.id === id)).filter((c): c is (typeof found)[number] => !!c);
    total = charities.length;
  } else {
    charities = shortlistRows.map((r) => r.charity).slice(0, MAX);
  }
  const fromPicks = picked.length > 0;

  return (
    <main className="pt-main" id="main">
      <p className="pt-hint" style={{ marginBottom: 16 }}>
        <Link href={fromPicks ? "/portal/directory" : "/portal"} style={{ textDecoration: "underline" }}>
          &larr; Back to {fromPicks ? "the directory" : "dashboard"}
        </Link>
      </p>
      <p className="pt-eyebrow">{fromPicks ? "Directory" : "Shortlist"}</p>
      <div className="pt-row" style={{ justifyContent: "space-between", alignItems: "baseline" }}>
        <h1 className="pt-title">Compare charities</h1>
        <PrintButton />
      </div>

      {charities.length < 2 ? (
        <div className="pt-empty">
          {fromPicks ? "Pick at least two charities to compare them side by side." : "Shortlist at least two charities to compare them side by side."}{" "}
          <Link href="/portal/directory" style={{ textDecoration: "underline" }}>Browse the Charity Directory</Link>.
        </div>
      ) : (
        <>
          <p className="pt-sub">
            {fromPicks ? "The charities you picked" : "Your shortlisted charities"} side by side. When you are ready, ask WAJIBU to connect you &ndash; WAJIBU takes over from there.
            {!fromPicks && total > MAX && ` Showing the ${MAX} most recently added of ${total}.`}
          </p>
          <div className="pt-tablewrap">
            <table className="pt-table" style={{ minWidth: 220 + charities.length * 220 }}>
              <caption style={{ position: "absolute", left: -9999 }}>Charities compared</caption>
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
                {charities.some((c) => myNotes.has(c.id)) && (
                  <tr>
                    <th scope="row">Your private note</th>
                    {charities.map((c) => <td key={c.id} style={{ whiteSpace: "pre-line" }}>{myNotes.get(c.id) ?? <span className="pt-hint">&ndash;</span>}</td>)}
                  </tr>
                )}
                <tr>
                  <th scope="row">Next step</th>
                  {charities.map((c) => (
                    <td key={c.id}>
                      <form action={requestConnection} style={{ marginBottom: 8 }}>
                        <input type="hidden" name="charityId" value={c.id} />
                        <button type="submit" className="pt-btn small">Connect me via WAJIBU</button>
                      </form>
                      {shortlisted.has(c.id) ? (
                        <form action={removeFromShortlist}>
                          <input type="hidden" name="charityId" value={c.id} />
                          <button type="submit" className="pt-btn small ghost">Remove from shortlist</button>
                        </form>
                      ) : (
                        <form action={addToShortlist}>
                          <input type="hidden" name="charityId" value={c.id} />
                          <input type="hidden" name="back" value="/portal/directory" />
                          <button type="submit" className="pt-btn small ghost">Add to shortlist</button>
                        </form>
                      )}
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
