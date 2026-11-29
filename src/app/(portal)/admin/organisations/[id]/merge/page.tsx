import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { mergeCharities } from "../../../actions";

export const metadata = { title: "Merge charities" };
export const dynamic = "force-dynamic";

/** Step 2 of merging: shows exactly what will move and asks for the duplicate's name as confirmation. */
export default async function MergePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string; error?: string }> }) {
  await requireUser("ADMIN");
  const { id } = await params;
  const { from, error } = await searchParams;
  const keep = await db.organisation.findUnique({ where: { id }, include: { charity: true, users: true } });
  const drop = from && /^[a-z0-9]{20,30}$/.test(from) && from !== id
    ? await db.organisation.findUnique({ where: { id: from }, include: { charity: true, users: true } })
    : null;
  if (!keep?.charity) notFound();

  if (!drop?.charity) {
    const others = await db.organisation.findMany({ where: { type: "CHARITY", id: { not: id } }, orderBy: { name: "asc" }, take: 500, select: { id: true, name: true, country: true } });
    return (
      <main className="pt-main narrow" id="main">
        <p className="pt-hint"><Link href={`/admin/organisations/${keep.id}`} style={{ textDecoration: "underline" }}>&larr; Back to {keep.name}</Link></p>
        <h1 className="pt-title">Merge a duplicate into {keep.name}</h1>
        <form method="get" className="pt-card pt-form">
          <div className="pt-field">
            <label htmlFor="from">The duplicate charity (it will be removed)</label>
            <select id="from" name="from" required defaultValue="">
              <option value="" disabled>Choose…</option>
              {others.map((o) => <option key={o.id} value={o.id}>{o.name} ({o.country})</option>)}
            </select>
          </div>
          <button type="submit" className="pt-btn dark">Review the merge</button>
        </form>
      </main>
    );
  }

  const [photos, shortlists, connections, views] = await Promise.all([
    db.photo.count({ where: { charityId: drop.charity.id } }),
    db.shortlist.count({ where: { charityId: drop.charity.id } }),
    db.connection.count({ where: { charityId: drop.charity.id } }),
    db.profileView.count({ where: { charityId: drop.charity.id } }),
  ]);
  const moveUser = keep.users.length === 0 && drop.users.length > 0;

  return (
    <main className="pt-main narrow" id="main">
      <p className="pt-hint"><Link href={`/admin/organisations/${keep.id}`} style={{ textDecoration: "underline" }}>&larr; Back to {keep.name}</Link></p>
      <h1 className="pt-title">Confirm the merge</h1>
      {error === "confirm" && <div className="pt-msg err" role="alert">The name you typed did not match, so nothing was changed.</div>}
      <section className="pt-card">
        <p>
          <strong>{drop.name}</strong> will be merged into <strong>{keep.name}</strong> and then permanently removed. This cannot be undone.{" "}
          <a href={`/api/portal/org-copy/${drop.id}`} download style={{ textDecoration: "underline" }}>Download a copy of {drop.name}</a> first if you want one.
        </p>
        <ul style={{ lineHeight: 1.8, paddingLeft: 20, margin: "12px 0" }}>
          <li>{photos} photo{photos === 1 ? "" : "s"}, {shortlists} shortlist entr{shortlists === 1 ? "y" : "ies"}, {connections} connection request{connections === 1 ? "" : "s"} and {views} profile view{views === 1 ? "" : "s"} move to {keep.name}.</li>
          <li>Empty fields on {keep.name} (summary, charity number) are filled from {drop.name}; sectors are combined; the higher compliance level is kept.</li>
          <li>{moveUser ? `${drop.name}'s login moves to ${keep.name}, which has none.` : drop.users.length ? `${drop.name}'s login is removed (${keep.name} keeps its own administrator).` : `${drop.name} has no login.`}</li>
        </ul>
        <form action={mergeCharities} className="pt-form">
          <input type="hidden" name="keepId" value={keep.id} />
          <input type="hidden" name="dropId" value={drop.id} />
          <div className="pt-field">
            <label htmlFor="confirm">Type <strong>{drop.name}</strong> to confirm</label>
            <input id="confirm" name="confirm" required autoComplete="off" />
          </div>
          <button type="submit" className="pt-btn dark">Merge and remove {drop.name}</button>
        </form>
      </section>
    </main>
  );
}
