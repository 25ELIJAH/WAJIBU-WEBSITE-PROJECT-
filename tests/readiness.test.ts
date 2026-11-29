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
