import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/portal/session";
import { db } from "@/lib/portal/db";
import { toCsv } from "@/lib/portal/csv-out";
import { parseSectors } from "@/lib/portal/constants";
import { getSectorLabels } from "@/lib/portal/sectors";
import { missingForPublish } from "@/lib/portal/readiness";
import { normaliseOrgStatus, orgWhere } from "@/lib/portal/search";

export const dynamic = "force-dynamic";

/** CSV roster of every organisation (optionally ?type=, ?status= and ?q=, the same filters as the list). WAJIBU administrators only. */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new NextResponse("Forbidden", { status: 403 });

  const params = new URL(req.url).searchParams;
  const t = params.get("type");
  const type = t === "CHARITY" || t === "COMPANY" ? t : null;
  const status = normaliseOrgStatus(params.get("status") ?? undefined);
  const q = (params.get("q") ?? "").trim().slice(0, 80);

  const [orgs, labels] = await Promise.all([
    db.organisation.findMany({
      where: orgWhere({ type, status, q }),
      include: {
        users: { select: { name: true, email: true, lastLoginAt: true }, orderBy: { createdAt: "asc" } },
        charity: { include: { _count: { select: { photos: true } } } },
        company: true,
      },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    }),
    getSectorLabels(),
  ]);

  const csv = toCsv([
    ["Name", "Type", "Country", "Account status", "Registered charity number", "Sectors", "Published", "Featured", "Compliance level", "Photos", "Still needs", "Industry", "Administrator", "Administrator email", "Last sign-in"],
    ...orgs.map((o) => {
      const c = o.charity;
      const a = o.users[0];
      return [
        o.name,
        o.type === "CHARITY" ? "Charity" : "Company",
        o.country,
        o.status === "APPROVED" ? "Active" : "Suspended",
        c?.registeredNumber ?? "",
        c ? parseSectors(c.sectors).map((s) => labels[s] ?? s).join("; ") : "",
        c ? (c.published ? "yes" : "no") : "",
        c ? (c.featured ? "yes" : "no") : "",
        c ? c.complianceLevel : "",
        c ? c._count.photos : "",
        c && !c.published ? missingForPublish({ summary: c.summary, registeredNumber: c.registeredNumber, sectors: c.sectors, photoCount: c._count.photos }, o.users.length > 0).join("; ") : "",
        o.company?.industry ?? "",
        a?.name ?? "",
        a?.email ?? "",
        a?.lastLoginAt ? a.lastLoginAt.toISOString().slice(0, 16).replace("T", " ") : "",
      ];
    }),
  ]);

  await db.auditLog.create({ data: { actorId: user.id, action: "report.export", detail: `organisations type=${type ?? "all"} status=${status ?? "any"}${q ? ` search="${q}"` : ""} rows=${orgs.length}` } });

  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="wajibu-organisations-${(type ?? "all").toLowerCase()}-${stamp}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
