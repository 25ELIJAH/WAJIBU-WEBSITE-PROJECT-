import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/portal/session";
import { db } from "@/lib/portal/db";
import { toCsv } from "@/lib/portal/csv-out";
import { COMPLIANCE_LEVELS, parseSectors } from "@/lib/portal/constants";
import { getSectorLabels } from "@/lib/portal/sectors";

export const dynamic = "force-dynamic";

/** A company's own shortlist as a CSV (company logins only). Only charities that are still published are listed. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "COMPANY" || !user.organisationId) return new NextResponse("Forbidden", { status: 403 });
  const companyId = user.organisationId;

  const [rows, connections, labels] = await Promise.all([
    db.shortlist.findMany({
      where: { companyId, charity: { published: true, organisation: { status: "APPROVED" } } },
      include: { charity: { include: { organisation: true } } },
      orderBy: { createdAt: "desc" },
    }),
    db.connection.findMany({ where: { companyId }, select: { charityId: true, status: true } }),
    getSectorLabels(),
  ]);
  const requested = new Map(connections.map((c) => [c.charityId, c.status]));
  const level = (n: number) => COMPLIANCE_LEVELS.find((l) => l.value === n)?.label ?? "";
  const status = (s: string | undefined) => (!s ? "Not requested" : s === "NEW" ? "Requested" : s === "IN_PROGRESS" ? "WAJIBU in contact" : "Closed");

  const csv = toCsv([
    ["charity", "country", "sectors", "compliance level", "charity number", "added to shortlist", "connection", "your note"],
    ...rows.map(({ charity: c, createdAt, note }) => [
      c.organisation.name,
      c.organisation.country,
      parseSectors(c.sectors).map((s) => labels[s] ?? s).join("; "),
      level(c.complianceLevel),
      c.registeredNumber ?? "",
      createdAt.toISOString().slice(0, 10),
      status(requested.get(c.id)),
      note,
    ]),
  ]);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="my-shortlist-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
