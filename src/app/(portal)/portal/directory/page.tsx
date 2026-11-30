import Link from "next/link";
import CharityMark from "../../CharityMark";
import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { parseSectors } from "@/lib/portal/constants";
import { getActiveSectors } from "@/lib/portal/sectors";
import { ci } from "@/lib/portal/search";
import { addToShortlist } from "../actions";

export const metadata = { title: "Charity Directory" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

export default async function DirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ sector?: string; q?: string; country?: string; page?: string; msg?: string }>;
}) {
  const user = await requireUser("COMPANY", "ADMIN");
  const sp = await searchParams;
  const sectors = await getActiveSectors();
  const countries = (
    await db.organisation.findMany({
      where: { type: "CHARITY", status: "APPROVED", charity: { is: { published: true } } },
      select: { country: true },
      distinct: ["country"],
    })
  )
    .map((o) => o.country)
    .sort((a, b) => a.localeCompare(b));
  const country = countries.find((c) => c === sp.country) ?? null;
  const active = sectors.find((s) => s.key === sp.sector)?.key ?? null;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const page = Math.max(parseInt(sp.page ?? "1", 10) || 1, 1);

  const rows = await db.charityProfile.findMany({
    where: {
      published: true,
      organisation: {
        status: "APPROVED",
        ...(country ? { country } : {}),
        ...(q ? { OR: [{ name: { contains: q, ...ci } }, { country: { contains: q, ...ci } }] } : {}),
      },
      ...(active ? { sectors: { contains: active } } : {}), // coarse; exact match below
    },
    include: { organisation: true, photos: { orderBy: { sort: "asc" }, take: 1, select: { file: true } } },
    // Featured first, then by compliance level, then A–Z
    orderBy: [{ featured: "desc" }, { complianceLevel: "desc" }, { organisation: { name: "asc" } }],
  });
  const matches = active ? rows.filter((c) => parseSectors(c.sectors).includes(active)) : rows;
  const pages = Math.max(Math.ceil(matches.length / PAGE_SIZE), 1);
  const current = Math.min(page, pages);
  const charities = matches.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const shortlisted =
    user.role === "COMPANY"
      ? new Set((await db.shortlist.findMany({ where: { companyId: user.organisationId! }, select: { charityId: true } })).map((s) => s.charityId))
      : new Set<string>();

  // undefined = keep the current value, null = clear it
  const href = (over: { sector?: string | null; q?: string | null; page?: number }) => {
    const p = new URLSearchParams();
    const sec = over.sector === undefined ? active : over.sector;
    const query = over.q === undefined ? q : over.q;
    if (sec) p.set("sector", sec);
    if (query) p.set("q", query);
    if (country) p.set("country", country);
    if (over.page && over.page > 1) p.set("page", String(over.page));
    const qs = p.toString();
    return `/portal/directory${qs ? `?${qs}` : ""}`;
  };

  return (
    <main className="pt-main" id="main">
      <p className="pt-eyebrow">Charity Directory</p>
      <h1 className="pt-title">Find a charity to support</h1>
      <p className="pt-sub">
        Browse vetted charities and filter by sector. Select several, add them to your shortlist and WAJIBU will help you
        connect.
      </p>
      {sp.msg === "none" && <div className="pt-msg info">Please select at least one charity first.</div>}

      <form action="/portal/directory" method="get" className="pt-filter" role="search" aria-label="Search charities">
        {active && <input type="hidden" name="sector" value={active} />}
        <input
          name="q"
          defaultValue={q}
          placeholder="Search by name or country"
          aria-label="Search by name or country"
          className="pt-search"
          maxLength={80}
        />
        {countries.length > 1 && (
          <select name="country" defaultValue={country ?? ""} aria-label="Filter by country" className="pt-search" style={{ maxWidth: 220 }}>
            <option value="">All countries</option>
            {countries.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
        <button type="submit" className="pt-btn small dark">Search</button>
        {(q || country) && <Link href={href({ q: null }).replace(/([?&])country=[^&]*&?/, "$1").replace(/[?&]$/, "")} className="pt-chip">Clear search</Link>}
      </form>

      <nav className="pt-filter" aria-label="Filter by sector">
        <Link href={href({ sector: null })} className={`pt-chip${!active ? " on" : ""}`}>All sectors</Link>
        {sectors.map((s) => (
          <Link key={s.key} href={href({ sector: s.key })} className={`pt-chip${active === s.key ? " on" : ""}`}>
            {s.label}
          </Link>
        ))}
      </nav>

      {charities.length === 0 ? (
        <div className="pt-empty">
          No charities to show{active || q || country ? " for this search" : " yet"}. New organisations are added as WAJIBU approves them.
        </div>
      ) : (
        <form action="/portal/compare" method="get">
          <p className="pt-hint" style={{ marginBottom: 14 }}>
            {matches.length} charit{matches.length === 1 ? "y" : "ies"}
          </p>
          <div className="pt-grid cols3">
            {charities.map((c) => (
              <div key={c.id} className="pt-charity">
                <CharityMark name={c.organisation.name} file={c.photos[0]?.file} />
                {c.featured && <span className="pt-featured">Featured</span>}
                <h3><Link href={`/portal/charity/${c.id}`}>{c.organisation.name}</Link></h3>
                <p className="pt-country">{c.organisation.country}</p>
                {user.role === "COMPANY" &&
                  (
                    <>
                      {shortlisted.has(c.id) && <p className="pt-pick"><span className="pt-pill ok">On your shortlist</span></p>}
                      <label className="pt-pick">
                        <input type="checkbox" name="charityId" value={c.id} /> Select
                      </label>
                    </>
                  )}
              </div>
            ))}
          </div>

          {pages > 1 && (
            <nav className="pt-pager" aria-label="Pages">
              {current > 1 && <Link href={href({ page: current - 1 })} className="pt-chip">&larr; Previous</Link>}
              <span className="pt-hint">Page {current} of {pages}</span>
              {current < pages && <Link href={href({ page: current + 1 })} className="pt-chip">Next &rarr;</Link>}
            </nav>
          )}

          {user.role === "COMPANY" && (
            <div className="pt-sticky">
              <div className="pt-bar">
                <span>Tick charities to add them to your dashboard, or two or more to compare them.</span>
                <div className="pt-row">
                  <button type="submit" formAction={addToShortlist} className="pt-btn">Add selected to shortlist</button>
                  <button type="submit" className="pt-btn ghost" style={{ color: "#fff", borderColor: "#fff" }}>Compare selected</button>
                </div>
              </div>
            </div>
          )}
        </form>
      )}
    </main>
  );
}
