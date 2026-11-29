import type { Prisma } from "@prisma/client";

/**
 * Case-insensitive "contains" for Prisma. SQLite's LIKE already ignores case; PostgreSQL needs
 * `mode: "insensitive"` (and SQLite rejects that option), so it is added only on Postgres.
 */
export const ci = /^postgres/i.test(process.env.DATABASE_URL ?? "") ? ({ mode: "insensitive" } as const) : {};

export const ORG_STATUS_FILTERS = {
  published: "Published",
  draft: "Draft",
  suspended: "Suspended",
  never: "Never signed in",
} as const;
export type OrgStatusFilter = keyof typeof ORG_STATUS_FILTERS;

export const normaliseOrgStatus = (v: string | undefined): OrgStatusFilter | null =>
  v && Object.hasOwn(ORG_STATUS_FILTERS, v) ? (v as OrgStatusFilter) : null;

/** Builds /admin/organisations?... keeping only the filters that are set. */
export function orgListHref(f: { type?: string | null; status?: string | null; q?: string | null }): string {
  const p = new URLSearchParams();
  if (f.type) p.set("type", f.type);
  if (f.status) p.set("status", f.status);
  if (f.q) p.set("q", f.q);
  const s = p.toString();
  return `/admin/organisations${s ? `?${s}` : ""}`;
}

/** The one place that turns the list filters into a database query (used by the page and the CSV export). */
export function orgWhere(f: { type?: string | null; status?: OrgStatusFilter | null; q?: string | null }): Prisma.OrganisationWhereInput {
  const q = (f.q ?? "").trim();
  return {
    ...(f.type === "CHARITY" || f.type === "COMPANY" ? { type: f.type } : {}),
    ...(q ? { OR: [{ name: { contains: q, ...ci } }, { country: { contains: q, ...ci } }] } : {}),
    ...(f.status === "published" ? { charity: { is: { published: true } } } : {}),
    ...(f.status === "draft" ? { charity: { is: { published: false } } } : {}),
    ...(f.status === "suspended" ? { status: { not: "APPROVED" } } : {}),
    // has at least one login, and none of them has ever signed in
    ...(f.status === "never" ? { users: { some: {}, none: { lastLoginAt: { not: null } } } } : {}),
  };
}

/** The CSV download link carries the same filters as the list on screen. */
export function orgExportHref(f: { type?: string | null; status?: string | null; q?: string | null }): string {
  return orgListHref(f).replace("/admin/organisations", "/api/portal/organisations");
}
