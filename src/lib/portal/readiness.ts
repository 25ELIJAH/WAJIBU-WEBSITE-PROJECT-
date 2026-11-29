import { parseSectors } from "./constants";

type CharityForReadiness = {
  summary: string;
  registeredNumber: string | null;
  sectors: string;
  photoCount: number;
};

/**
 * What a draft charity still needs before WAJIBU should tick "Published". Used on the Organisations list
 * so a freshly imported batch can be worked through quickly. Advice only – it never blocks publishing.
 */
export function missingForPublish(c: CharityForReadiness, hasAdministrator: boolean): string[] {
  const missing: string[] = [];
  if (!c.summary.trim()) missing.push("summary");
  if (!(c.registeredNumber ?? "").trim()) missing.push("charity number");
  if (parseSectors(c.sectors).length === 0) missing.push("sector");
  if (c.photoCount === 0) missing.push("photo");
  if (!hasAdministrator) missing.push("administrator");
  return missing;
}

export type Completeness = { done: number; total: number; percent: number; missing: string[] };

function score(checks: [string, boolean][]): Completeness {
  const missing = checks.filter(([, ok]) => !ok).map(([label]) => label);
  const total = checks.length;
  const done = total - missing.length;
  return { done, total, percent: Math.round((done / total) * 100), missing };
}

/** How complete a charity's profile is: the same five things missingForPublish looks for. */
export function charityCompleteness(c: CharityForReadiness, hasAdministrator: boolean): Completeness {
  return score([
    ["summary", !!c.summary.trim()],
    ["charity number", !!(c.registeredNumber ?? "").trim()],
    ["sector", parseSectors(c.sectors).length > 0],
    ["photo", c.photoCount > 0],
    ["administrator", hasAdministrator],
  ]);
}

/** How complete a company's profile is: industry and priorities (which drive suggestions) plus a login. */
export function companyCompleteness(c: { industry?: string | null; values?: string | null } | null, hasAdministrator: boolean): Completeness {
  return score([
    ["industry", !!c?.industry?.trim()],
    ["values & priorities", !!c?.values?.trim()],
    ["administrator", hasAdministrator],
  ]);
}

export type Quality = { score: number; improve: string[] };

/**
 * A richer 0-100 score than "complete or not", to decide which charity profiles to polish first. Weights add up to 100.
 * Advice for staff only: it never blocks publishing and companies never see it.
 */
export function charityQuality(
  c: CharityForReadiness & { complianceLevel: number },
  hasAdministrator: boolean
): Quality {
  const summary = c.summary.trim().length;
  const parts: [number, number, string | null][] = [
    // [points earned, points possible, what to improve]
    [summary >= 150 ? 25 : summary >= 40 ? 12 : 0, 25, summary >= 150 ? null : summary === 0 ? "write a summary" : "lengthen the summary (150+ characters)"],
    [(c.registeredNumber ?? "").trim() ? 15 : 0, 15, (c.registeredNumber ?? "").trim() ? null : "add the charity number"],
    [parseSectors(c.sectors).length > 0 ? 10 : 0, 10, parseSectors(c.sectors).length > 0 ? null : "choose a sector"],
    [c.photoCount >= 3 ? 25 : c.photoCount > 0 ? 12 : 0, 25, c.photoCount >= 3 ? null : c.photoCount === 0 ? "add photos (3+)" : "add more photos (3+)"],
    [c.complianceLevel > 0 ? 15 : 0, 15, c.complianceLevel > 0 ? null : "set a compliance level"],
    [hasAdministrator ? 10 : 0, 10, hasAdministrator ? null : "assign an administrator"],
  ];
  return { score: parts.reduce((n, p) => n + p[0], 0), improve: parts.map((p) => p[2]).filter((x): x is string => !!x) };
}
