import { test } from "node:test";
import assert from "node:assert/strict";
import { missingForPublish } from "../src/lib/portal/readiness";

const complete = { summary: "Plants trees.", registeredNumber: "1234567", sectors: "environment", photoCount: 2 };

test("readiness: a complete charity with an administrator has nothing missing", () => {
  assert.deepEqual(missingForPublish(complete, true), []);
});

test("readiness: an imported bare charity lists everything still needed", () => {
  const bare = { summary: "", registeredNumber: null, sectors: "", photoCount: 0 };
  assert.deepEqual(missingForPublish(bare, false), ["summary", "charity number", "sector", "photo", "administrator"]);
});

test("readiness: whitespace-only text counts as missing", () => {
  assert.deepEqual(missingForPublish({ ...complete, summary: "   ", registeredNumber: " " }, true), ["summary", "charity number"]);
});

import { charityCompleteness, companyCompleteness } from "../src/lib/portal/readiness";

test("charityCompleteness: counts what is filled in and names what is missing", () => {
  const empty = charityCompleteness({ summary: " ", registeredNumber: null, sectors: "", photoCount: 0 }, false);
  assert.deepEqual([empty.done, empty.total, empty.percent], [0, 5, 0]);
  const part = charityCompleteness({ summary: "Hi", registeredNumber: "123", sectors: "", photoCount: 0 }, true);
  assert.equal(part.percent, 60);
  assert.deepEqual(part.missing, ["sector", "photo"]);
});

test("companyCompleteness: a missing profile row counts as nothing filled in", () => {
  assert.equal(companyCompleteness(null, true).percent, 33);
  assert.equal(companyCompleteness({ industry: "Retail", values: "Water" }, true).percent, 100);
});

import { charityQuality } from "../src/lib/portal/readiness";

test("charityQuality: a bare profile scores 0, a rich one 100, partial credit in between", () => {
  const bare = charityQuality({ summary: "", registeredNumber: null, sectors: "", photoCount: 0, complianceLevel: 0 }, false);
  assert.equal(bare.score, 0);
  assert.equal(bare.improve.length, 6);
  const rich = charityQuality({ summary: "x".repeat(200), registeredNumber: "123", sectors: "environment", photoCount: 3, complianceLevel: 4 }, true);
  assert.equal(rich.score, 100);
  assert.deepEqual(rich.improve, []);
  const mid = charityQuality({ summary: "x".repeat(60), registeredNumber: "123", sectors: "environment", photoCount: 1, complianceLevel: 0 }, true);
  assert.equal(mid.score, 12 + 15 + 10 + 12 + 0 + 10);
  assert.ok(mid.improve.includes("lengthen the summary (150+ characters)"));
  assert.ok(mid.improve.includes("add more photos (3+)"));
});
