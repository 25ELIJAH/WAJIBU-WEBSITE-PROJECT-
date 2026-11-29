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
