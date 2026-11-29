import "server-only";
import { db } from "./db";
import { missingForPublish } from "./readiness";

export type Attention = { staleConns: number; readyDrafts: number; neverSignedIn: number; pendingRequests: number };

/** What needs a person at WAJIBU: shared by the admin home page and the weekly admin digest email. */
export async function loadAttention(): Promise<Attention> {
  const staleCutoff = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);
  const [staleConns, drafts, neverSignedIn, pendingRequests] = await Promise.all([
    db.connection.count({ where: { status: "NEW", createdAt: { lt: staleCutoff } } }),
    db.charityProfile.findMany({
      where: { published: false, organisation: { status: "APPROVED" } },
      include: { organisation: { include: { users: { select: { id: true }, take: 1 } } }, _count: { select: { photos: true } } },
    }),
    db.organisation.count({ where: { status: "APPROVED", users: { some: {}, none: { lastLoginAt: { not: null } } } } }),
    db.accessRequest.count({ where: { status: "PENDING" } }),
  ]);
  const readyDrafts = drafts.filter(
    (d) =>
      missingForPublish(
        { summary: d.summary, registeredNumber: d.registeredNumber, sectors: d.sectors, photoCount: d._count.photos },
        d.organisation.users.length > 0
      ).length === 0
  ).length;
  return { staleConns, readyDrafts, neverSignedIn, pendingRequests };
}
