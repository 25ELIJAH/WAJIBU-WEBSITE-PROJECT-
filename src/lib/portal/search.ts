/**
 * Case-insensitive "contains" for Prisma. SQLite's LIKE already ignores case; PostgreSQL needs
 * `mode: "insensitive"` (and SQLite rejects that option), so it is added only on Postgres.
 */
export const ci = /^postgres/i.test(process.env.DATABASE_URL ?? "") ? ({ mode: "insensitive" } as const) : {};

export const ORG_STATUS_FILTERS = {
  published: "Published",
  draft: "Draft",
  suspended: "Suspended",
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
