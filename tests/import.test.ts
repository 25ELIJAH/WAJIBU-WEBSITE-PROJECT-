import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { nameKey, normaliseCountry, numberKey, planImport, summarisePlan } from "../src/lib/portal/import";
import { parseCsv } from "../src/lib/portal/csv";

test("normaliseCountry: abbreviations, casing and spacing", () => {
  assert.equal(normaliseCountry("UK"), "United Kingdom");
  assert.equal(normaliseCountry(" usa "), "United States");
  assert.equal(normaliseCountry("GHANA"), "Ghana");
  assert.equal(normaliseCountry("south  africa"), "South Africa");
  assert.equal(normaliseCountry("democratic republic of the congo"), "Democratic Republic of the Congo");
  assert.equal(normaliseCountry("Côte d'Ivoire"), "Côte d'Ivoire"); // already fine: untouched
  assert.equal(normaliseCountry("Kenya"), "Kenya");
});

test("keys: spelling differences in names and numbers do not hide a duplicate", () => {
  assert.equal(nameKey("The Clean Water Initiative"), nameKey("clean  water initiative"));
  assert.equal(nameKey("Hope & Light Trust"), nameKey("Hope and Light"));
  assert.notEqual(nameKey("Hope Haven"), nameKey("Hope Heaven"));
  assert.equal(numberKey("RC 445-566"), numberKey("rc445566"));
});

const ctx = {
  sectorLookup: new Map([["environment", "environment"], ["education", "education"], ["social welfare", "social-welfare"], ["orphanage", "orphanage"], ["health", "health"]]),
  maxLevel: 5,
  existing: [
    { name: "Existing Charity Ltd", country: "Zambia", registeredNumber: "8880001" },
    { name: "Little Stars Orphanage", country: "Malawi", registeredNumber: null },
  ],
};

function plan() {
  const rows = parseCsv(readFileSync(new URL("./fixtures/messy-charities.csv", import.meta.url), "utf8"));
  const header = rows[0].map((h) => h.trim().toLowerCase().replace(/[\s-]+/g, "_"));
  return planImport(header, rows.slice(1), ctx);
}

test("import plan: the messy sample file is sorted into create / skip / problem", () => {
  const p = plan();
  const by = (row: number) => p.find((r) => r.row === row)!;
  assert.equal(by(2).status, "create");
  assert.equal(by(3).data?.name, "Hope Children's Home"); // whitespace collapsed
  assert.equal(by(3).data?.country, "Ghana"); // ALL CAPS fixed
  assert.equal(by(3).data?.published, true);
  assert.equal(by(4).status, "create"); // "The Clean Water Initiative", nigeria
  assert.equal(by(5).status, "skip"); // same charity repeated in file
  assert.match(by(5).note, /repeats row 4|same charity number as row 4/);
  assert.equal(by(6).data?.country, "United Kingdom");
  assert.ok(by(6).warnings.includes("summary is very short"));
  assert.ok(by(7).warnings.some((w) => w.includes("Sport"))); // unknown sector ignored
  assert.ok(by(7).warnings.some((w) => w.includes("compliance level")));
  assert.equal(by(7).data?.level, 5); // clamped
  assert.equal(by(8).status, "skip"); // already exists in the directory
  assert.equal(by(9).status, "problem"); // no name
  assert.equal(by(10).status, "skip"); // exact repeat
  assert.equal(by(11).data?.country, "United States");
  assert.equal(by(11).data?.level, 0); // "abc" -> 0 with a warning
  assert.equal(by(12).status, "skip"); // existing charity, same record
  assert.equal(by(13).status, "skip"); // same number as an existing one
  assert.match(by(13).note, /already belongs to/);
  assert.equal(by(14).data?.name, "Café de la Paix Foundation");
  assert.equal(by(14).data?.country, "Côte d'Ivoire");
});

test("import plan: the summary groups warnings and counts outcomes", () => {
  const s = summarisePlan(plan());
  assert.match(s.title, /^\d+ to create, \d+ skipped, 1 with problems$/);
  assert.ok(s.lines.some((l) => l.includes("not recognised")));
  assert.ok(s.lines.some((l) => l.startsWith("Row 9: problem")));
});
