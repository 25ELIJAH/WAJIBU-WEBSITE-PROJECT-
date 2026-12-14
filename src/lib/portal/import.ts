/**
 * Planning a charity CSV import without touching the database, so the same logic powers both the
 * "Check file" preview and the real import, and can be tested. Real-world files are messy: the plan catches
 * duplicates (even spelled slightly differently, or repeated inside the file), tidies country names, and
 * warns about thin profiles, before anything is saved.
 */

const COUNTRY_ALIASES: Record<string, string> = {
  uk: "United Kingdom", "u.k.": "United Kingdom", gb: "United Kingdom", "great britain": "United Kingdom", britain: "United Kingdom",
  england: "United Kingdom", scotland: "United Kingdom", wales: "United Kingdom", "northern ireland": "United Kingdom",
  usa: "United States", us: "United States", "u.s.a.": "United States", "u.s.": "United States", america: "United States", "united states of america": "United States",
  uae: "United Arab Emirates", drc: "Democratic Republic of the Congo", "dr congo": "Democratic Republic of the Congo",
  "ivory coast": "Côte d'Ivoire", swaziland: "Eswatini",
};
const SMALL = new Set(["of", "and", "the", "d'ivoire"]);

/** Tidies a country: trims, fixes ALL CAPS / all lower case, and maps common abbreviations (UK, USA, UAE…). */
export function normaliseCountry(raw: string): string {
  const t = raw.replace(/\s+/g, " ").trim();
  const alias = COUNTRY_ALIASES[t.toLowerCase()];
  if (alias) return alias;
  if (t.length > 3 && (t === t.toLowerCase() || t === t.toUpperCase())) {
    return t.toLowerCase().split(" ").map((w, i) => (i > 0 && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
  }
  return t;
}

/** A comparison key for charity names: case, accents, punctuation, a leading "The" and a trailing "Ltd" do not matter. */
export function nameKey(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^the /, "")
    .replace(/ (ltd|limited|inc|trust)$/, "")
    .trim();
}

/** A comparison key for registered numbers: "RC 123-456" and "rc123456" are the same. */
export const numberKey = (raw: string): string => raw.toLowerCase().replace(/[^a-z0-9]/g, "");

export type ExistingCharity = { name: string; country: string; registeredNumber: string | null };
export type PlannedRow = {
  row: number; // 1-based line in the file, counting the header as row 1
  status: "create" | "skip" | "problem";
  note: string; // why it is skipped / a problem
  warnings: string[];
  data?: { name: string; country: string; registeredNumber: string | null; summary: string; sectors: string[]; level: number; published: boolean };
};

export type ImportContext = { sectorLookup: Map<string, string>; maxLevel: number; existing: ExistingCharity[] };

export function planImport(header: string[], rows: string[][], ctx: ImportContext): PlannedRow[] {
  const col = (name: string) => header.indexOf(name);
  const iName = col("name"), iCountry = col("country"), iNum = col("registered_number"), iSec = col("sectors"), iSum = col("summary"), iLvl = col("compliance_level"), iPub = col("published");

  const seenByName = new Map<string, number>();
  const seenByNumber = new Map<string, number>();
  const existingByName = new Map(ctx.existing.map((e) => [`${nameKey(e.name)}|${normaliseCountry(e.country).toLowerCase()}`, e]));
  const existingByNumber = new Map(ctx.existing.filter((e) => e.registeredNumber).map((e) => [numberKey(e.registeredNumber!), e]));

  return rows.map((cells, idx) => {
    const row = idx + 2;
    const get = (i: number) => (i >= 0 ? (cells[i] ?? "").trim() : "");
    const name = get(iName).replace(/\s+/g, " ").slice(0, 160);
    const rawCountry = get(iCountry);
    const country = normaliseCountry(rawCountry).slice(0, 80);
    const warnings: string[] = [];

    if (name.length < 2 || country.length < 2) return { row, status: "problem", note: "name and country are required", warnings };

    const nKey = `${nameKey(name)}|${country.toLowerCase()}`;
    const number = get(iNum).slice(0, 60);
    const numKey = numberKey(number);

    const dupName = existingByName.get(nKey);
    if (dupName) return { row, status: "skip", note: `“${dupName.name}” already exists`, warnings };
    if (numKey && existingByNumber.has(numKey)) return { row, status: "skip", note: `charity number ${number} already belongs to “${existingByNumber.get(numKey)!.name}”`, warnings };
    if (seenByName.has(nKey)) return { row, status: "skip", note: `repeats row ${seenByName.get(nKey)} of this file`, warnings };
    if (numKey && seenByNumber.has(numKey)) return { row, status: "skip", note: `same charity number as row ${seenByNumber.get(numKey)}`, warnings };
    seenByName.set(nKey, row);
    if (numKey) seenByNumber.set(numKey, row);

    if (rawCountry.replace(/\s+/g, " ").trim() !== country) warnings.push(`country “${rawCountry}” stored as “${country}”`);

    const sectorNames = get(iSec).split(/[;|]/).map((s) => s.trim()).filter(Boolean);
    const sectors: string[] = [];
    for (const s of sectorNames) {
      const key = ctx.sectorLookup.get(s.toLowerCase());
      if (key) { if (!sectors.includes(key)) sectors.push(key); } else warnings.push(`sector “${s}” not recognised (ignored)`);
    }
    if (sectorNames.length === 0) warnings.push("no sector");

    const summary = get(iSum).slice(0, 5000);
    if (summary.length === 0) warnings.push("no summary");
    else if (summary.length < 40) warnings.push("summary is very short");
    if (!number) warnings.push("no charity number");

    const rawLevel = get(iLvl);
    let level = 0;
    if (rawLevel) {
      const n = parseInt(rawLevel, 10);
      if (Number.isNaN(n) || n < 0 || n > ctx.maxLevel) warnings.push(`compliance level “${rawLevel}” is not 0 to ${ctx.maxLevel} (stored as ${Number.isNaN(n) ? 0 : Math.min(Math.max(n, 0), ctx.maxLevel)})`);
      level = Number.isNaN(n) ? 0 : Math.min(Math.max(n, 0), ctx.maxLevel);
    }

    return {
      row,
      status: "create",
      note: "",
      warnings,
      data: { name, country, registeredNumber: number || null, summary, sectors, level, published: /^(y|yes|true|1)$/i.test(get(iPub)) },
    };
  });
}

/** Human-readable report lines: counts first, then each kind of issue once with the rows it affects. */
export function summarisePlan(plan: PlannedRow[]): { title: string; lines: string[] } {
  const created = plan.filter((p) => p.status === "create").length;
  const skipped = plan.filter((p) => p.status === "skip");
  const problems = plan.filter((p) => p.status === "problem");
  const lines: string[] = [];
  for (const p of [...problems, ...skipped].slice(0, 8)) lines.push(`Row ${p.row}: ${p.status === "problem" ? "problem: " : "skipped: "}${p.note}`);
  if (problems.length + skipped.length > 8) lines.push(`…and ${problems.length + skipped.length - 8} more skipped or problem rows`);

  const byWarning = new Map<string, number[]>();
  for (const p of plan) for (const w of p.warnings) {
    const kind = w.replace(/“[^”]*”/g, "…"); // group "sector X not recognised" and "sector Y not recognised"
    byWarning.set(kind, [...(byWarning.get(kind) ?? []), p.row]);
  }
  for (const [kind, rows] of [...byWarning].slice(0, 6)) lines.push(`${rows.length} row${rows.length === 1 ? "" : "s"}: ${kind} (${rows.length === 1 ? "row" : "rows"} ${rows.slice(0, 6).join(", ")}${rows.length > 6 ? "…" : ""})`);
  return { title: `${created} to create, ${skipped.length} skipped, ${problems.length} with problems`, lines };
}
