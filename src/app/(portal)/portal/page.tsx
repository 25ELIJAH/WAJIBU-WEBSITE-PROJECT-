import Link from "next/link";
import CharityMark from "../CharityMark";
import PrintButton from "../PrintButton";
import { redirect } from "next/navigation";
import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { parseSectors } from "@/lib/portal/constants";
import { getSectorLabels } from "@/lib/portal/sectors";
import { suggest, words } from "@/lib/portal/matching";
import { companyCompleteness } from "@/lib/portal/readiness";
import CharityView from "../CharityView";
import Meter from "../Meter";
import Icon, { type IconName } from "../icons";
import { removeFromShortlist, requestChange, requestConnection, saveShortlistNote } from "./actions";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

const MSG: Record<string, string> = {
  added: "Added to your shortlist.",
  removed: "Removed from your shortlist.",
  noted: "Note saved.",
  connected: "Request sent. WAJIBU will take over and be in touch.",
  exists: "You already have an open connection request with the selected charities.",
  none: "Please select at least one charity first.",
  changesent: "Request sent. WAJIBU will be in touch.",
  changeempty: "Please describe the change you would like.",
  changelimit: "You have sent several requests today. WAJIBU will reply to them before you send more.",
};

export default async function PortalHome({ searchParams }: { searchParams: Promise<{ msg?: string; pw?: string }> }) {
  const user = await requireUser("COMPANY", "CHARITY", "ADMIN");
  if (user.role === "ADMIN") redirect("/admin");
  const { msg, pw } = await searchParams;

  /* ───────── charity: their own page, read only ───────── */
  if (user.role === "CHARITY") {
    const charity = await db.charityProfile.findUnique({
      where: { organisationId: user.organisationId! },
      include: { organisation: true, photos: { orderBy: { sort: "asc" } } },
    });
    if (!charity) return <main className="pt-main" id="main"><div className="pt-empty">Your profile is being prepared by WAJIBU.</div></main>;
    const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    // counts only, never which company: companies stay private to WAJIBU
    const [viewers, shortlists] = charity.published
      ? await Promise.all([
          db.profileView.findMany({ where: { charityId: charity.id, createdAt: { gte: since30 } }, select: { companyId: true }, distinct: ["companyId"] }),
          db.shortlist.count({ where: { charityId: charity.id, createdAt: { gte: since30 } } }),
        ])
      : [[], 0];
    return (
      <main className="pt-main" id="main">
        {pw && <div className="pt-msg ok">Your password has been updated.</div>}
        {msg && MSG[msg] && <div className={`pt-msg ${msg === "changeempty" || msg === "changelimit" ? "info" : "ok"}`} role="status">{MSG[msg]}</div>}
        <CharityView charity={charity}>
          {!charity.published && (
            <div className="pt-msg info">
              Your profile is not yet visible to companies. WAJIBU will publish it once it has been reviewed.
            </div>
          )}
          {charity.published && (
            <div className="pt-card" style={{ marginBottom: 20 }}>
              <h3 style={{ fontSize: 18 }}>Interest in the last 30 days</h3>
              <p style={{ margin: "8px 0 0", fontSize: 15 }}>
                {viewers.length === 0 && shortlists === 0
                  ? "No companies have looked at your profile yet. WAJIBU will tell you as soon as one does."
                  : <>{viewers.length} {viewers.length === 1 ? "company has" : "companies have"} viewed your profile and {shortlists} {shortlists === 1 ? "has" : "have"} shortlisted it.</>}
              </p>
              <p className="pt-hint" style={{ marginTop: 6 }}>Counts only: company names stay private. WAJIBU introduces you when a company asks to connect.</p>
            </div>
          )}
          <p className="pt-hint" style={{ marginBottom: 20 }}>
            Profile content and photos are managed by WAJIBU. To request a change, email{" "}
            <a href="mailto:Admin1@wajibu.uk" style={{ textDecoration: "underline" }}>Admin1@wajibu.uk</a>, or send a request below.
          </p>
          <details className="pt-card" style={{ marginBottom: 20 }}>
            <summary style={{ cursor: "pointer", fontWeight: 600, color: "var(--gd)" }}>Request a change to your profile</summary>
            <form action={requestChange} className="pt-form" style={{ marginTop: 14 }}>
              <div className="pt-field">
                <label htmlFor="change">What would you like changed?</label>
                <textarea id="change" name="change" required maxLength={1500} placeholder="e.g. please update our summary, or add a photo of our new school" />
              </div>
              <div><button type="submit" className="pt-btn small">Send to WAJIBU</button></div>
            </form>
          </details>
        </CharityView>
      </main>
    );
  }

  /* ───────── company dashboard ───────── */
  const companyId = user.organisationId!;
  const labels = await getSectorLabels();
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [shortlist, connections, notes, fresh, profile, pool, viewed] = await Promise.all([
    db.shortlist.findMany({
      where: { companyId, charity: { published: true } },
      include: { charity: { include: { organisation: true, photos: { orderBy: { sort: "asc" }, take: 1, select: { file: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
    db.connection.findMany({
      where: { companyId },
      // STATUS entries only: NOTE entries are WAJIBU's internal notes and must not reach a company
      omit: { adminNote: true }, // WAJIBU's internal note is never loaded for a company
      include: { charity: { include: { organisation: true } }, events: { where: { kind: "STATUS" }, orderBy: { createdAt: "asc" } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }),
    // charities WAJIBU has added to the directory in the last 30 days that this company has not already shortlisted
    db.charityProfile.findMany({
      where: { published: true, organisation: { status: "APPROVED", createdAt: { gte: since } }, shortlisted: { none: { companyId } } },
      include: { organisation: true, photos: { orderBy: { sort: "asc" }, take: 1, select: { file: true } } },
      orderBy: { organisation: { createdAt: "desc" } },
      take: 6,
    }),
    db.companyProfile.findUnique({ where: { organisationId: companyId } }),
    // every published charity this company has not shortlisted, already in directory order (featured, compliance, A-Z)
    db.charityProfile.findMany({
      where: { published: true, organisation: { status: "APPROVED" }, shortlisted: { none: { companyId } } },
      include: { organisation: true, photos: { orderBy: { sort: "asc" }, take: 1, select: { file: true } } },
      orderBy: [{ featured: "desc" }, { complianceLevel: "desc" }, { organisation: { name: "asc" } }],
    }),
    // charities this company opened recently (newest first, one entry each)
    db.profileView.findMany({ where: { companyId, createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, distinct: ["charityId"], select: { charityId: true }, take: 30 }),
  ]);

  // Charities looked at in the last 30 days that are not shortlisted or already requested, so a company can pick up where it left off
  const viewedIds = viewed.map((v) => v.charityId);
  const requestedIds = new Set(connections.filter((c) => c.status !== "CLOSED").map((c) => c.charityId));
  const viewedCharities = viewedIds.length
    ? await db.charityProfile.findMany({
        where: { id: { in: viewedIds }, published: true, organisation: { status: "APPROVED" }, shortlisted: { none: { companyId } } },
        include: { organisation: true, photos: { orderBy: { sort: "asc" }, take: 1, select: { file: true } } },
      })
    : [];
  const recentlyViewed = viewedIds
    .map((id) => viewedCharities.find((c) => c.id === id))
    .filter((c): c is (typeof viewedCharities)[number] => !!c && !requestedIds.has(c.id))
    .slice(0, 3);

  // Suggestions from the company's own industry / values text (see src/lib/portal/matching.ts)
  // The causes a company cares about come from its "values & priorities". Its industry says what it does, not
  // what it wants to support ("Food & beverage" is not an interest in hunger), so it is only a fallback.
  const companyText = profile?.values?.trim() || profile?.industry || "";
  const profileDone = companyCompleteness(profile, true);
  const poolById = new Map(pool.map((c) => [c.id, c]));
  const suggestions = suggest(
    companyText,
    pool.map((c) => ({ id: c.id, text: `${c.organisation.name} ${c.summary}`, sectorLabels: parseSectors(c.sectors).map((k) => labels[k] ?? k) })),
    3
  );

  return (
    <main className="pt-main" id="main">
      <header className="pt-welcome">
        <p className="pt-welcome-kicker">{user.organisation!.name}</p>
        <h1 className="pt-title">Your dashboard</h1>
        <p>Shortlist charities, then ask WAJIBU to connect you.</p>
        <nav className="pt-actions" aria-label="Quick actions">
          <Link href="/portal/directory"><Icon name="directory" />Charity Directory</Link>
          {shortlist.length >= 2 && <Link href="/portal/compare"><Icon name="reports" />Compare</Link>}
          <Link href="/portal/account"><Icon name="account" />Your profile</Link>
        </nav>
      </header>
      <div className="pt-stats">
        {([
          { n: shortlist.length, l: "Shortlisted", note: "Your saved charities", icon: "charity" },
          { n: connections.filter((c) => c.status !== "CLOSED").length, l: "Open requests", note: "With WAJIBU", icon: "connections" },
          { n: fresh.length, l: "New this month", note: "Added to the directory", icon: "status" },
        ] as { n: number; l: string; note: string; icon: IconName }[]).map((x) => (
          <div key={x.l} className="pt-statcard">
            <span className="pt-chip-ico"><Icon name={x.icon} size={20} /></span>
            <b>{x.n}</b>
            <span className="pt-statcard-l">{x.l}</span>
            <small>{x.note}</small>
          </div>
        ))}
      </div>
      {pw && <div className="pt-msg ok">Your password has been updated.</div>}
      {msg && MSG[msg] && <div className={`pt-msg ${msg === "none" || msg === "exists" ? "info" : "ok"}`} role="status">{MSG[msg]}</div>}

      {words(companyText).length === 0 ? (
        <div className="pt-msg info" style={{ marginBottom: 32 }}>
          Want suggestions? Tell us your industry and the causes you care about on your{" "}
          <Link href="/portal/account#prof" style={{ textDecoration: "underline" }}>Account page</Link> and we will point you to charities that fit.
          <div style={{ maxWidth: 320, marginTop: 10 }}><Meter c={profileDone} label="Your profile" /></div>
        </div>
      ) : suggestions.length > 0 ? (
        <section aria-labelledby="suggested" style={{ marginBottom: 40 }}>
          <h2 id="suggested" style={{ fontSize: 28, marginBottom: 6 }}>Suggested for you</h2>
          <p className="pt-hint" style={{ marginBottom: 14 }}>
            Based on the priorities in your <Link href="/portal/account" style={{ textDecoration: "underline" }}>company profile</Link>. WAJIBU reviews every introduction.
          </p>
          <div className="pt-grid cols3">
            {suggestions.map((sg) => {
              const c = poolById.get(sg.id)!;
              return (
                <div key={c.id} className="pt-charity">
                  <CharityMark name={c.organisation.name} file={c.photos[0]?.file} />
                  {c.featured && <span className="pt-featured">Featured</span>}
                  <h3><Link href={`/portal/charity/${c.id}`}>{c.organisation.name}</Link></h3>
                  <p className="pt-country">{c.organisation.country}</p>
                  <p className="pt-hint">Matches your interest in {sg.because.join(", ")}</p>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {recentlyViewed.length > 0 && (
        <section aria-labelledby="viewed" style={{ marginBottom: 40 }}>
          <h2 id="viewed" style={{ fontSize: 28, marginBottom: 6 }}>Pick up where you left off</h2>
          <p className="pt-hint" style={{ marginBottom: 14 }}>Charities you looked at recently but have not shortlisted.</p>
          <div className="pt-grid cols3">
            {recentlyViewed.map((c) => (
              <div key={c.id} className="pt-charity">
                  <CharityMark name={c.organisation.name} file={c.photos[0]?.file} />
                {c.featured && <span className="pt-featured">Featured</span>}
                <h3><Link href={`/portal/charity/${c.id}`}>{c.organisation.name}</Link></h3>
                <p className="pt-country">{c.organisation.country}</p>
                <div className="pt-tags">
                  {parseSectors(c.sectors).map((s) => <span key={s} className="pt-tag">{labels[s] ?? s}</span>)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {fresh.length > 0 && (
        <section aria-labelledby="fresh" style={{ marginBottom: 40 }}>
          <h2 id="fresh" style={{ fontSize: 28, marginBottom: 14 }}>New to the directory</h2>
          <div className="pt-grid cols3">
            {fresh.map((c) => (
              <div key={c.id} className="pt-charity">
                  <CharityMark name={c.organisation.name} file={c.photos[0]?.file} />
                <span className="pt-featured">New</span>
                <h3><Link href={`/portal/charity/${c.id}`}>{c.organisation.name}</Link></h3>
                <p className="pt-country">{c.organisation.country}</p>
                <div className="pt-tags">
                  {parseSectors(c.sectors).map((s) => <span key={s} className="pt-tag">{labels[s] ?? s}</span>)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="pt-row" style={{ justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
        <h2 style={{ fontSize: 28, margin: 0 }}>Shortlisted charities</h2>
        <div className="pt-row pt-noprint">
          {shortlist.length >= 2 && <Link href="/portal/compare" className="pt-btn small dark">Compare side by side</Link>}
          {shortlist.length >= 1 && <a href="/api/portal/shortlist" className="pt-btn small ghost" download>Download CSV</a>}
          {shortlist.length >= 1 && <PrintButton />}
        </div>
      </div>
      {shortlist.length === 0 ? (
        <div className="pt-empty">
          Nothing shortlisted yet. <Link href="/portal/directory" style={{ textDecoration: "underline" }}>Browse the Charity Directory</Link> and
          select the organisations you would like to support.
        </div>
      ) : (
        <form>
          <div className="pt-grid cols3">
            {shortlist.map(({ charity: c, note }) => (
              <div key={c.id} className="pt-charity">
                  <CharityMark name={c.organisation.name} file={c.photos[0]?.file} />
                {c.featured && <span className="pt-featured">Featured</span>}
                <h3><Link href={`/portal/charity/${c.id}`}>{c.organisation.name}</Link></h3>
                <p className="pt-country">{c.organisation.country}</p>
                <div className="pt-tags">
                  {parseSectors(c.sectors).map((s) => <span key={s} className="pt-tag">{labels[s] ?? s}</span>)}
                </div>
                <div className="pt-field pt-note">
                  <label htmlFor={`sn-${c.id}`}>Your private note</label>
                  <textarea id={`sn-${c.id}`} name="shortlistNote" form={`snf-${c.id}`} defaultValue={note} maxLength={500} rows={2} />
                  <button type="submit" form={`snf-${c.id}`} className="pt-btn small ghost pt-noprint" aria-label={`Save note for ${c.organisation.name}`}>
                    Save note
                  </button>
                </div>
                <label className="pt-pick">
                  <input type="checkbox" name="charityId" value={c.id} /> Select
                </label>
              </div>
            ))}
          </div>
          <div className="pt-sticky">
            <div className="pt-bar">
              <div className="pt-field" style={{ flex: "1 1 260px" }}>
                <label htmlFor="note" style={{ color: "#fff" }}>Message for WAJIBU (optional)</label>
                <input id="note" name="note" maxLength={1000} placeholder="e.g. interested in a long-term partnership" />
              </div>
              <div className="pt-row">
                <button type="submit" formAction={requestConnection} className="pt-btn">Connect me via WAJIBU</button>
                <button type="submit" formAction={removeFromShortlist} className="pt-btn ghost" style={{ color: "#fff", borderColor: "#fff" }}>Remove selected</button>
              </div>
            </div>
          </div>
        </form>
      )}

      {shortlist.map(({ charity: c }) => (
        <form key={c.id} id={`snf-${c.id}`} action={saveShortlistNote}>
          <input type="hidden" name="noteCharityId" value={c.id} />
        </form>
      ))}

      <div className="pt-grid cols2" style={{ marginTop: 40 }}>
        <section>
          <h2 style={{ fontSize: 28, marginBottom: 14 }}>Connection requests</h2>
          {connections.length === 0 ? (
            <div className="pt-empty">No requests yet.</div>
          ) : (
            <div className="pt-grid">
              {connections.map((c) => {
                const step = c.status === "NEW" ? 1 : c.status === "IN_PROGRESS" ? 2 : 3;
                // Dates come from the recorded status changes; requests from before the history existed fall back to updatedAt
                const changed = (status: string) =>
                  c.events.filter((e) => e.text === status).at(-1)?.createdAt ?? (c.events.length ? null : c.updatedAt);
                const steps = [
                  { label: "Received", date: c.createdAt },
                  { label: "WAJIBU in contact", date: step >= 2 ? changed("IN_PROGRESS") : null },
                  { label: "Closed", date: step === 3 ? changed("CLOSED") : null },
                ];
                return (
                  <div key={c.id} className="pt-card" style={{ padding: 16 }}>
                    <strong>{c.charity.organisation.name}</strong>
                    <ol className="pt-steps" aria-label={`Progress of your request to ${c.charity.organisation.name}`}>
                      {steps.map((s, i) => (
                        <li key={s.label} className={i + 1 < step ? "done" : i + 1 === step ? "now" : ""} aria-current={i + 1 === step ? "step" : undefined}>
                          <span>{s.label}</span>
                          {s.date && <small>{s.date.toLocaleDateString("en-GB")}</small>}
                        </li>
                      ))}
                    </ol>
                  </div>
                );
              })}
            </div>
          )}
        </section>
        <section>
          <h2 style={{ fontSize: 28, marginBottom: 14 }}>Latest notifications</h2>
          {notes.length === 0 ? (
            <div className="pt-empty">You&rsquo;re all caught up.</div>
          ) : (
            <ul className="pt-note">
              {notes.map((n) => (
                <li key={n.id} className={n.readAt ? "read" : ""}>
                  <b>{n.title}</b>
                  {n.body && <span>{n.body}</span>}
                </li>
              ))}
            </ul>
          )}
          <p className="pt-hint" style={{ marginTop: 12 }}><Link href="/portal/notifications" style={{ textDecoration: "underline" }}>All notifications</Link></p>
        </section>
      </div>
    </main>
  );
}
