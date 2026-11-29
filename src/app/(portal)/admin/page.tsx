import Link from "next/link";
import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { emailConfigured } from "@/lib/portal/mail";
import { missingForPublish } from "@/lib/portal/readiness";
import FlashBox from "./FlashBox";

export const metadata = { title: "Admin overview" };
export const dynamic = "force-dynamic";

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ pw?: string }> }) {
  const user = await requireUser("ADMIN");
  const { pw } = await searchParams;

  const [pending, charities, companies, published, newConns, openConns, recent, deletions] = await Promise.all([
    db.accessRequest.count({ where: { status: "PENDING" } }),
    db.organisation.count({ where: { type: "CHARITY" } }),
    db.organisation.count({ where: { type: "COMPANY" } }),
    db.charityProfile.count({ where: { published: true } }),
    db.connection.count({ where: { status: "NEW" } }),
    db.connection.count({ where: { status: { in: ["NEW", "IN_PROGRESS"] } } }),
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 6 }),
    db.deletionRequest.count({ where: { status: "PENDING" } }),
  ]);

  // what needs a human today: stale requests, drafts that are ready, logins nobody has used
  const staleCutoff = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);
  const [staleConns, drafts, neverSignedIn] = await Promise.all([
    db.connection.count({ where: { status: "NEW", createdAt: { lt: staleCutoff } } }),
    db.charityProfile.findMany({ where: { published: false, organisation: { status: "APPROVED" } }, include: { organisation: { include: { users: { select: { id: true }, take: 1 } } }, _count: { select: { photos: true } } } }),
    db.organisation.count({ where: { status: "APPROVED", users: { some: {}, none: { lastLoginAt: { not: null } } } } }),
  ]);
  const readyDrafts = drafts.filter((d) => missingForPublish({ summary: d.summary, registeredNumber: d.registeredNumber, sectors: d.sectors, photoCount: d._count.photos }, d.organisation.users.length > 0).length === 0).length;
  const attention = [
    { n: staleConns, text: `connection request${staleConns === 1 ? " has" : "s have"} waited more than 5 days with no response`, href: "/admin/connections?status=NEW" },
    { n: readyDrafts, text: `draft charit${readyDrafts === 1 ? "y is" : "ies are"} complete and ready to publish`, href: "/admin/organisations?type=CHARITY&status=draft" },
    { n: neverSignedIn, text: `organisation${neverSignedIn === 1 ? " has" : "s have"} never signed in`, href: "/admin/organisations?status=never" },
  ].filter((a) => a.n > 0);

  const stats = [
    { n: pending, l: "Access requests waiting", href: "/admin/requests" },
    { n: newConns, l: "New connection requests", href: "/admin/connections" },
    ...(deletions > 0 ? [{ n: deletions, l: "Deletion requests waiting", href: "/admin/requests" }] : []),
    { n: charities, l: `Charities (${published} published)`, href: "/admin/organisations?type=CHARITY" },
    { n: companies, l: "Companies", href: "/admin/organisations?type=COMPANY" },
  ];

  return (
    <main className="pt-main" id="main">
      <p className="pt-eyebrow">WAJIBU administration</p>
      <h1 className="pt-title">Welcome, {user.name.split(" ")[0]}</h1>
      <p className="pt-sub">{openConns} connection request{openConns === 1 ? "" : "s"} currently open.</p>
      {pw && <div className="pt-msg ok">Your password has been updated.</div>}
      <FlashBox />
      {!emailConfigured() && (
        <div className="pt-msg info" role="status">
          Email is not set up yet, so password-reset links and notifications are not being emailed (they still appear in the portal).
          Add <code>RESEND_API_KEY</code> in the hosting settings to turn email on &ndash; see the go-live checklist in docs/PORTAL.md.
        </div>
      )}

      {attention.length > 0 && (
        <section className="pt-card" style={{ marginBottom: 24 }} aria-labelledby="attn">
          <h2 id="attn" style={{ fontSize: 22, marginBottom: 8 }}>Needs attention</h2>
          <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
            {attention.map((a) => (
              <li key={a.href}><Link href={a.href} style={{ textDecoration: "underline" }}><strong>{a.n}</strong> {a.text}</Link></li>
            ))}
          </ul>
        </section>
      )}

      <div className="pt-grid cols3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        {stats.map((s) => (
          <Link key={s.l} href={s.href} className="pt-card">
            <div className="pt-stat">{s.n}</div>
            <div className="pt-stat-l">{s.l}</div>
          </Link>
        ))}
      </div>

      <h2 style={{ fontSize: 28, margin: "40px 0 14px" }}>Latest activity</h2>
      {recent.length === 0 ? (
        <div className="pt-empty">Nothing yet.</div>
      ) : (
        <ul className="pt-note">
          {recent.map((n) => (
            <li key={n.id} className={n.readAt ? "read" : ""}>
              <b>{n.href ? <Link href={n.href}>{n.title}</Link> : n.title}</b>
              {n.body && <span>{n.body}</span>}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
