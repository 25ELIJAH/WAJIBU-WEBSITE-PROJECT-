import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/portal/session";
import { db } from "@/lib/portal/db";
import { toCsv } from "@/lib/portal/csv-out";
import { makeZip } from "@/lib/portal/zip";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : "");

/**
 * A full copy of the portal's data as a ZIP of CSV files, for WAJIBU administrators only. It deliberately leaves out
 * password hashes, reset tokens and session data, and does not include photo files (those stay in storage).
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new NextResponse("Forbidden", { status: 403 });

  const [orgs, users, connections, shortlists, activity, requests, events] = await Promise.all([
    db.organisation.findMany({ include: { charity: true, company: true }, orderBy: [{ type: "asc" }, { name: "asc" }] }),
    db.user.findMany({ include: { organisation: { select: { name: true } } }, orderBy: { email: "asc" } }),
    db.connection.findMany({ include: { company: { select: { name: true } }, charity: { include: { organisation: { select: { name: true } } } } }, orderBy: { createdAt: "asc" } }),
    db.shortlist.findMany({ include: { company: { select: { name: true } }, charity: { include: { organisation: { select: { name: true } } } } }, orderBy: { createdAt: "asc" } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 5000 }),
    db.accessRequest.findMany({ orderBy: { createdAt: "asc" } }),
    db.connectionEvent.findMany({ include: { connection: { select: { company: { select: { name: true } }, charity: { select: { organisation: { select: { name: true } } } } } } }, orderBy: { createdAt: "asc" } }),
  ]);

  const stamp = new Date().toISOString().slice(0, 10);
  const files = [
    {
      name: "README.txt",
      content:
        `WAJIBU portal backup, ${new Date().toISOString()}\r\n\r\n` +
        `One CSV per table. Password hashes, reset tokens and sessions are NOT included, and neither are photo files.\r\n` +
        `The activity log has the latest 5000 entries. Keep this file somewhere private: it contains contact details and\r\n` +
        `companies' private priorities.\r\n`,
    },
    {
      name: "organisations.csv",
      content: toCsv([
        ["id", "type", "name", "country", "status", "created"],
        ...orgs.map((o) => [o.id, o.type, o.name, o.country, o.status, iso(o.createdAt)]),
      ]),
    },
    {
      name: "charity-profiles.csv",
      content: toCsv([
        ["organisation", "country", "registered number", "sectors", "compliance level", "published", "featured", "summary"],
        ...orgs.filter((o) => o.charity).map((o) => [o.name, o.country, o.charity!.registeredNumber, o.charity!.sectors, o.charity!.complianceLevel, o.charity!.published, o.charity!.featured, o.charity!.summary]),
      ]),
    },
    {
      name: "company-profiles.csv",
      content: toCsv([
        ["organisation", "country", "industry", "values and priorities"],
        ...orgs.filter((o) => o.company).map((o) => [o.name, o.country, o.company!.industry, o.company!.values]),
      ]),
    },
    {
      name: "logins.csv",
      content: toCsv([
        ["name", "email", "role", "organisation", "active", "last sign-in", "created"],
        ...users.map((u) => [u.name, u.email, u.role, u.organisation?.name ?? "", u.active, iso(u.lastLoginAt), iso(u.createdAt)]),
      ]),
    },
    {
      name: "connection-requests.csv",
      content: toCsv([
        ["company", "charity", "status", "company note", "WAJIBU note", "requested", "last updated"],
        ...connections.map((c) => [c.company.name, c.charity.organisation.name, c.status, c.note, c.adminNote, iso(c.createdAt), iso(c.updatedAt)]),
      ]),
    },
    {
      name: "connection-history.csv",
      content: toCsv([
        ["when", "company", "charity", "kind", "detail", "by"],
        ...events.map((e) => [iso(e.createdAt), e.connection.company.name, e.connection.charity.organisation.name, e.kind, e.text, e.actorName]),
      ]),
    },
    {
      name: "shortlists.csv",
      content: toCsv([["company", "charity", "added"], ...shortlists.map((s) => [s.company.name, s.charity.organisation.name, iso(s.createdAt)])]),
    },
    {
      name: "access-requests.csv",
      content: toCsv([
        ["type", "organisation", "country", "contact", "email", "phone", "registered number", "message", "status", "received"],
        ...requests.map((r) => [r.type, r.orgName, r.country, r.contactName, r.email, r.phone, r.registeredNumber, r.message, r.status, iso(r.createdAt)]),
      ]),
    },
    {
      name: "activity-log.csv",
      content: toCsv([["when", "who (login id)", "action", "detail"], ...activity.map((a) => [iso(a.createdAt), a.actorId ?? "", a.action, a.detail])]),
    },
  ];

  await db.auditLog.create({ data: { actorId: user.id, action: "backup.export", detail: `${files.length - 1} tables` } });

  return new NextResponse(makeZip(files) as BodyInit, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="wajibu-backup-${stamp}.zip"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
