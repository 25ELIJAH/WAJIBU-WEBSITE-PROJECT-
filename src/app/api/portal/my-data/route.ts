import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/portal/session";
import { db } from "@/lib/portal/db";

export const dynamic = "force-dynamic";

/**
 * "Download my data": a charity or company administrator gets a JSON copy of what the portal holds about their own
 * organisation and login. It never includes password hashes, other organisations' details, or which companies
 * looked at a charity (charities only ever see counts).
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || !user.organisationId || user.role === "ADMIN") return new NextResponse("Forbidden", { status: 403 });
  const orgId = user.organisationId;

  const org = await db.organisation.findUnique({ where: { id: orgId }, include: { charity: { include: { photos: { select: { caption: true, sort: true } } } }, company: true } });
  if (!org) return new NextResponse("Not found", { status: 404 });

  const [notifications, activity, shortlist, connections, viewCount, shortlistedCount, connectionCount] = await Promise.all([
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 500, select: { title: true, body: true, createdAt: true, readAt: true } }),
    db.auditLog.findMany({ where: { actorId: user.id }, orderBy: { createdAt: "desc" }, take: 500, select: { action: true, createdAt: true } }),
    user.role === "COMPANY" ? db.shortlist.findMany({ where: { companyId: orgId }, include: { charity: { include: { organisation: { select: { name: true } } } } } }) : [],
    user.role === "COMPANY"
      ? db.connection.findMany({ where: { companyId: orgId }, include: { charity: { include: { organisation: { select: { name: true } } } }, events: { where: { kind: "STATUS" }, orderBy: { createdAt: "asc" } } } })
      : db.connection.findMany({ where: { charity: { organisationId: orgId } }, select: { status: true, createdAt: true } }),
    org.charity ? db.profileView.count({ where: { charityId: org.charity.id } }) : 0,
    org.charity ? db.shortlist.count({ where: { charityId: org.charity.id } }) : 0,
    org.charity ? db.connection.count({ where: { charityId: org.charity.id } }) : 0,
  ]);

  await db.auditLog.create({ data: { actorId: user.id, action: "data.export", detail: orgId } });

  const data = {
    exportedAt: new Date().toISOString(),
    login: { name: user.name, email: user.email, role: user.role, lastSignIn: user.lastLoginAt },
    organisation: { name: org.name, country: org.country, type: org.type, status: org.status, since: org.createdAt },
    charityProfile: org.charity
      ? { registeredNumber: org.charity.registeredNumber, summary: org.charity.summary, sectors: org.charity.sectors, complianceLevel: org.charity.complianceLevel, published: org.charity.published, featured: org.charity.featured, photos: org.charity.photos }
      : undefined,
    companyProfile: org.company ? { industry: org.company.industry, valuesAndPriorities: org.company.values } : undefined,
    interestInYourProfile: org.charity ? { views: viewCount, shortlists: shortlistedCount, connectionRequests: connectionCount, note: "Counts only. Company names are not shared with charities." } : undefined,
    shortlist: user.role === "COMPANY" ? (shortlist as { charity: { organisation: { name: string } }; note: string; createdAt: Date }[]).map((s) => ({ charity: s.charity.organisation.name, added: s.createdAt, yourNote: s.note })) : undefined,
    connectionRequests:
      user.role === "COMPANY"
        ? (connections as { charity: { organisation: { name: string } }; status: string; note: string; createdAt: Date; events: { text: string; createdAt: Date }[] }[]).map((c) => ({ charity: c.charity.organisation.name, status: c.status, yourNote: c.note, requested: c.createdAt, statusHistory: c.events.map((e) => ({ status: e.text, when: e.createdAt })) }))
        : (connections as { status: string; createdAt: Date }[]).map((c) => ({ status: c.status, requested: c.createdAt })),
    notifications,
    yourActivity: activity,
  };

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="my-wajibu-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
