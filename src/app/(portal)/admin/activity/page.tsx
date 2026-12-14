import Link from "next/link";
import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { describeLog } from "@/lib/portal/feed";

export const metadata = { title: "Activity log" };
export const dynamic = "force-dynamic";

/** Filter chips -> the action prefixes they cover (actions are recorded as "area.verb"). */
const AREAS: Record<string, { label: string; prefixes: string[] }> = {
  signins: { label: "Sign-ins", prefixes: ["login", "logout", "twostep."] },
  passwords: { label: "Passwords", prefixes: ["password", "user.reset"] },
  orgs: { label: "Organisations", prefixes: ["org.", "charity.", "company.", "photo.", "sector.", "staff.", "request."] },
  matching: { label: "Matching", prefixes: ["connection.", "shortlist."] },
  deletions: { label: "Deletions & exports", prefixes: ["deletion.", "report.", "charity.import"] },
  email: { label: "Email problems", prefixes: ["mail."] },
};

const PER_PAGE = 25;
// A bare database id tells staff nothing, so it is left out of the Detail column.
const readable = (detail: string | null) => (detail && !/^c[a-z0-9]{20,}$/.test(detail) ? detail : null);

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ area?: string; page?: string }> }) {
  await requireUser("ADMIN");
  const { area, page: rawPage } = await searchParams;
  const active = area && AREAS[area] ? area : null;

  const where = active ? { OR: AREAS[active].prefixes.map((p) => ({ action: { startsWith: p } })) } : {};
  const pages = Math.max(1, Math.ceil((await db.auditLog.count({ where })) / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(rawPage)) || 1));
  const logs = await db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER_PAGE, take: PER_PAGE });
  const pageHref = (n: number) => `/admin/activity?${active ? `area=${active}&` : ""}page=${n}`;
  const ids = [...new Set(logs.map((l) => l.actorId).filter((x): x is string => !!x))];
  const people = new Map(
    (await db.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, email: true } })).map((u) => [u.id, u])
  );

  return (
    <main className="pt-main" id="main">
      <p className="pt-eyebrow">Oversight</p>
      <h1 className="pt-title">Activity log</h1>
      <p className="pt-sub">A record of sign-ins, account changes, approvals, deletions and exports. Newest first.</p>

      <div className="pt-subnav">
        <Link href="/admin/activity" className={`pt-chip${!active ? " on" : ""}`}>Everything</Link>
        {Object.entries(AREAS).map(([k, v]) => (
          <Link key={k} href={`/admin/activity?area=${k}`} className={`pt-chip${active === k ? " on" : ""}`}>{v.label}</Link>
        ))}
      </div>

      {logs.length === 0 ? (
        <div className="pt-empty">Nothing recorded yet.</div>
      ) : (
        <div className="pt-tablewrap pt-stack">
          <table className="pt-table">
            <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Detail</th></tr></thead>
            <tbody>
              {logs.map((l) => {
                const who = l.actorId ? people.get(l.actorId) : null;
                return (
                  <tr key={l.id}>
                    <td style={{ whiteSpace: "nowrap" }}>{l.createdAt.toLocaleString("en-GB")}</td>
                    <td>{who ? <>{who.name}<br /><span className="pt-hint">{who.email}</span></> : <span className="pt-hint">{l.actorId ? "Removed user" : "Not signed in"}</span>}</td>
                    <td>{describeLog(l.action)}</td>
                    <td className="pt-hint" style={{ wordBreak: "break-word" }}>{readable(l.detail)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <nav className="pt-pager" aria-label="Activity pages">
          {page > 1 && <Link href={pageHref(page - 1)} className="pt-btn small ghost">Newer</Link>}
          <span className="pt-hint">Page {page} of {pages}</span>
          {page < pages && <Link href={pageHref(page + 1)} className="pt-btn small ghost">Older</Link>}
        </nav>
      )}
    </main>
  );
}
