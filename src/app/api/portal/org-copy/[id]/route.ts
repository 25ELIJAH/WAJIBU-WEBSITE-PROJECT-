import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/portal/session";
import { db } from "@/lib/portal/db";

export const dynamic = "force-dynamic";

/**
 * A JSON copy of one organisation for WAJIBU administrators, to keep before deleting or merging it. It holds the
 * profile, logins (no password hashes), shortlists, connection requests and photo captions. Photo files are not included.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new NextResponse("Forbidden", { status: 403 });
  const { id } = await params;
  if (!/^[a-z0-9]{20,30}$/.test(id)) return new NextResponse("Not found", { status: 404 });

  const org = await db.organisation.findUnique({
    where: { id },
    include: {
      users: { select: { name: true, email: true, role: true, active: true, lastLoginAt: true, createdAt: true } },
      company: true,
      charity: { include: { photos: { select: { caption: true, sort: true } } } },
    },
  });
  if (!org) return new NextResponse("Not found", { status: 404 });

  const [shortlistedBy, shortlisted, requestsMade, requestsReceived, views] = await Promise.all([
    org.charity ? db.shortlist.findMany({ where: { charityId: org.charity.id }, include: { company: { select: { name: true } } } }) : [],
    org.company ? db.shortlist.findMany({ where: { companyId: org.id }, include: { charity: { include: { organisation: { select: { name: true } } } } } }) : [],
    org.company ? db.connection.findMany({ where: { companyId: org.id }, include: { charity: { include: { organisation: { select: { name: true } } } }, events: { orderBy: { createdAt: "asc" } } } }) : [],
    org.charity ? db.connection.findMany({ where: { charityId: org.charity.id }, include: { company: { select: { name: true } }, events: { orderBy: { createdAt: "asc" } } } }) : [],
    org.charity ? db.profileView.count({ where: { charityId: org.charity.id } }) : 0,
  ]);

  await db.auditLog.create({ data: { actorId: user.id, action: "org.copy", detail: `${org.id} ${org.name}` } });

  const data = {
    copiedAt: new Date().toISOString(),
    organisation: { id: org.id, name: org.name, country: org.country, type: org.type, status: org.status, created: org.createdAt },
    logins: org.users,
    charityProfile: org.charity
      ? { registeredNumber: org.charity.registeredNumber, summary: org.charity.summary, sectors: org.charity.sectors, complianceLevel: org.charity.complianceLevel, published: org.charity.published, featured: org.charity.featured, photos: org.charity.photos, profileViews: views }
      : undefined,
    companyProfile: org.company ? { industry: org.company.industry, valuesAndPriorities: org.company.values } : undefined,
    shortlistedByCompanies: shortlistedBy.map((s) => ({ company: s.company.name, added: s.createdAt })),
    shortlistedCharities: shortlisted.map((s) => ({ charity: s.charity.organisation.name, added: s.createdAt })),
    connectionRequestsMade: requestsMade.map((c) => ({ charity: c.charity.organisation.name, status: c.status, note: c.note, wajibuNote: c.adminNote, requested: c.createdAt, history: c.events.map((e) => ({ kind: e.kind, detail: e.text, by: e.actorName, when: e.createdAt })) })),
    connectionRequestsReceived: requestsReceived.map((c) => ({ company: c.company.name, status: c.status, note: c.note, wajibuNote: c.adminNote, requested: c.createdAt, history: c.events.map((e) => ({ kind: e.kind, detail: e.text, by: e.actorName, when: e.createdAt })) })),
  };
  const safe = org.name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 40) || "organisation";
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="copy-of-${safe}.json"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
