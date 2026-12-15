import Link from "next/link";
import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { emailConfigured } from "@/lib/portal/mail";
import { loadAttention } from "@/lib/portal/attention";
import { FEED_ACTIONS, describeEvent } from "@/lib/portal/feed";
import FlashBox from "./FlashBox";
import Icon, { type IconName } from "../icons";

export const metadata = { title: "Admin overview" };
export const dynamic = "force-dynamic";

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ pw?: string }> }) {
  const user = await requireUser("ADMIN");
  const { pw } = await searchParams;

  const [pending, charities, companies, published, newConns, progressConns, closedConns, recent, deletions] = await Promise.all([
    db.accessRequest.count({ where: { status: "PENDING" } }),
    db.organisation.count({ where: { type: "CHARITY" } }),
    db.organisation.count({ where: { type: "COMPANY" } }),
    db.charityProfile.count({ where: { published: true } }),
    db.connection.count({ where: { status: "NEW" } }),
    db.connection.count({ where: { status: "IN_PROGRESS" } }),
    db.connection.count({ where: { status: "CLOSED" } }),
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 6 }),
    db.deletionRequest.count({ where: { status: "PENDING" } }),
  ]);

  const { staleConns, readyDrafts, neverSignedIn } = await loadAttention();

  // recent happenings, from the audit log (the full log is under Activity)
  const events = await db.auditLog.findMany({ where: { action: { in: FEED_ACTIONS } }, orderBy: { createdAt: "desc" }, take: 8 });
  const actorIds = [...new Set(events.map((e) => e.actorId).filter((x): x is string => !!x))];
  const actors = new Map(
    (await db.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, name: true, organisation: { select: { name: true } } } })).map((u) => [u.id, u])
  );
  const attention: { n: number; text: string; href: string; icon: IconName }[] = [
    { n: staleConns, text: `connection request${staleConns === 1 ? "" : "s"} waiting over 5 days`, href: "/admin/connections?status=NEW", icon: "clock" as const },
    { n: readyDrafts, text: `draft${readyDrafts === 1 ? "" : "s"} ready to publish`, href: "/admin/organisations?type=CHARITY&status=draft", icon: "status" as const },
    { n: neverSignedIn, text: `organisation${neverSignedIn === 1 ? "" : "s"} never signed in`, href: "/admin/organisations?status=never", icon: "alert" as const },
  ].filter((a) => a.n > 0);

  const stats: { n: number; l: string; note: string; href: string; icon: IconName }[] = [
    { n: pending, l: "Access requests", note: pending ? "Waiting for you" : "All clear", href: "/admin/requests", icon: "requests" },
    { n: newConns, l: "New connections", note: newConns ? "Waiting for you" : "All clear", href: "/admin/connections", icon: "connections" },
    ...(deletions > 0 ? [{ n: deletions, l: "Deletion requests", note: "Waiting for you", href: "/admin/requests", icon: "trash" as const }] : []),
    { n: charities, l: "Charities", note: `${published} published`, href: "/admin/organisations?type=CHARITY", icon: "charity" },
    { n: companies, l: "Companies", note: "In the portal", href: "/admin/organisations?type=COMPANY", icon: "company" },
  ];

  const conns = newConns + progressConns + closedConns;
  const bars = [
    { l: "Charities published", n: published, of: charities, href: "/admin/organisations?type=CHARITY" },
    { l: "Connections new", n: newConns, of: conns, href: "/admin/connections?status=NEW" },
    { l: "Connections in progress", n: progressConns, of: conns, href: "/admin/connections?status=IN_PROGRESS" },
    { l: "Connections closed", n: closedConns, of: conns, href: "/admin/connections?status=CLOSED" },
  ];

  const actions: { l: string; href: string; icon: IconName }[] = [
    { l: "Organisations", href: "/admin/organisations", icon: "organisations" },
    { l: "Import charities", href: "/admin/import", icon: "import" },
    { l: "Announce", href: "/admin/announce", icon: "announce" },
    { l: "Reports", href: "/admin/reports", icon: "reports" },
  ];
  const open = newConns + progressConns;

  return (
    <main className="pt-main" id="main">
      <header className="pt-welcome">
        <p className="pt-welcome-kicker">{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="pt-title">Welcome, {user.name.split(" ")[0]}</h1>
        <p>{open} connection request{open === 1 ? "" : "s"} open.</p>
        <nav className="pt-actions" aria-label="Quick actions">
          {actions.map((x) => (
            <Link key={x.href} href={x.href}><Icon name={x.icon} />{x.l}</Link>
          ))}
        </nav>
      </header>
      {pw && <div className="pt-msg ok">Your password has been updated.</div>}
      <FlashBox />
      {!emailConfigured() && (
        <div className="pt-msg info" role="status">
          Email is not set up yet, so password resets and notifications are not being emailed. <Link href="/admin/status" style={{ textDecoration: "underline" }}>See Status</Link>
        </div>
      )}

      <div className="pt-stats">
        {stats.map((x) => (
          <Link key={x.l} href={x.href} className="pt-statcard">
            <span className="pt-chip-ico"><Icon name={x.icon} size={20} /></span>
            <b>{x.n}</b>
            <span className="pt-statcard-l">{x.l}</span>
            <small>{x.note}</small>
          </Link>
        ))}
      </div>

      <div className="pt-dash">
        <section className="pt-panel" aria-labelledby="attn">
          <h2 id="attn">Needs attention</h2>
          {attention.length === 0 ? (
            <p className="pt-hint">Nothing waiting. All clear.</p>
          ) : (
            <ul className="pt-rows">
              {attention.map((x) => (
                <li key={x.href}>
                  <Link href={x.href}>
                    <span className="pt-chip-ico warn"><Icon name={x.icon} /></span>
                    <span><strong>{x.n}</strong> {x.text}</span>
                    <Icon name="arrow" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="pt-panel" aria-labelledby="glance">
          <h2 id="glance">At a glance</h2>
          <ul className="pt-bars">
            {bars.map((b) => (
              <li key={b.l}>
                <Link href={b.href}>
                  <span>{b.l}</span>
                  <b>{b.n} of {b.of}</b>
                  <i aria-hidden="true"><i style={{ width: `${b.of ? Math.round((b.n / b.of) * 100) : 0}%` }} /></i>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="pt-panel" aria-labelledby="happened">
          <h2 id="happened">Recent activity</h2>
          {events.length === 0 ? (
            <p className="pt-hint">Nothing yet.</p>
          ) : (
            <ol className="pt-timeline">
              {events.map((e) => {
                const who = e.actorId ? actors.get(e.actorId) : null;
                return (
                  <li key={e.id}>
                    <b>{who ? who.name : "A former user"}{who?.organisation ? ` (${who.organisation.name})` : ""} {describeEvent(e.action)}</b>
                    <span>{e.createdAt.toLocaleString("en-GB")}</span>
                  </li>
                );
              })}
            </ol>
          )}
          <Link href="/admin/activity" className="pt-more">Full activity log <Icon name="arrow" size={15} /></Link>
        </section>

        <section className="pt-panel" aria-labelledby="notes">
          <h2 id="notes">Your notifications</h2>
          {recent.length === 0 ? (
            <p className="pt-hint">Nothing yet.</p>
          ) : (
            <ol className="pt-timeline">
              {recent.map((n) => (
                <li key={n.id} className={n.readAt ? "read" : ""}>
                  <b>{n.href ? <Link href={n.href}>{n.title}</Link> : n.title}</b>
                  {n.body && <span>{n.body}</span>}
                </li>
              ))}
            </ol>
          )}
          <Link href="/portal/notifications" className="pt-more">All notifications <Icon name="arrow" size={15} /></Link>
        </section>
      </div>
    </main>
  );
}
