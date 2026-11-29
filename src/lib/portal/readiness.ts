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
