import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { missingForPublish } from "@/lib/portal/readiness";
import CharityView from "../../../../CharityView";

export const metadata = { title: "Preview as a company" };
export const dynamic = "force-dynamic";

/** Shows a charity profile exactly as a signed-in company would see it. Nothing is recorded (no profile view). */
export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("ADMIN");
  const { id } = await params;
  const org = await db.organisation.findUnique({
    where: { id },
    include: { users: { select: { id: true } }, charity: { include: { organisation: true, photos: { orderBy: { sort: "asc" } } } } },
  });
  if (!org || !org.charity) notFound();
  const c = org.charity;
  const missing = missingForPublish({ summary: c.summary, registeredNumber: c.registeredNumber, sectors: c.sectors, photoCount: c.photos.length }, org.users.length > 0);

  return (
    <main className="pt-main" id="main">
      <p className="pt-hint" style={{ marginBottom: 14 }}>
        <Link href={`/admin/organisations/${org.id}`} style={{ textDecoration: "underline" }}>&larr; Back to {org.name}</Link>
      </p>
      <div className={`pt-msg ${c.published ? "ok" : "err"}`} role="status">
        <strong>Preview.</strong>{" "}
        {c.published
          ? "This profile is published, so companies see exactly what is below."
          : missing.length
            ? `This is a draft and companies cannot see it. Before it can be published: ${missing.join(", ")}.`
            : "This is a draft and companies cannot see it yet, but it is complete and ready to publish."}
      </div>
      <CharityView charity={c} />
    </main>
  );
}
