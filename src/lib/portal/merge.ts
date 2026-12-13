import { parseSectors } from "./constants";

type Profile = { summary: string; registeredNumber: string | null; sectors: string; complianceLevel: number; featured: boolean };

/** The profile the kept charity ends up with: its own values win, empty ones are filled from the duplicate. */
export function mergedProfile(keep: Profile, drop: Profile): Profile {
  return {
    summary: keep.summary.trim() ? keep.summary : drop.summary,
    registeredNumber: (keep.registeredNumber ?? "").trim() ? keep.registeredNumber : drop.registeredNumber,
    sectors: [...new Set([...parseSectors(keep.sectors), ...parseSectors(drop.sectors)])].join(","),
    complianceLevel: Math.max(keep.complianceLevel, drop.complianceLevel),
    featured: keep.featured || drop.featured,
  };
}

/** Shortlist entries of the duplicate: companies that already shortlisted the kept charity are dropped, the rest move. */
export function planShortlists(keepCompanyIds: string[], dropEntries: { id: string; companyId: string }[]) {
  const have = new Set(keepCompanyIds);
  const seen = new Set<string>();
  const remove: string[] = [];
  const move: string[] = [];
  for (const e of dropEntries) {
    if (have.has(e.companyId) || seen.has(e.companyId)) remove.push(e.id);
    else move.push(e.id);
    seen.add(e.companyId);
  }
  return { move, remove };
}

/** One private shortlist note from two: both are kept when they differ. */
export const mergedNote = (keep: string, drop: string) => [...new Set([keep.trim(), drop.trim()].filter(Boolean))].join(" / ");

/** Moved photos are placed after the kept charity's own, keeping their relative order. */
export const photoOffset = (keepSorts: number[]) => Math.max(0, ...keepSorts) + 1000;
