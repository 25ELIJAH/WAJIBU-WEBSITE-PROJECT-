import { test } from "node:test";
import assert from "node:assert/strict";
import { FEED_ACTIONS, describeEvent } from "../src/lib/portal/feed";

test("feed: known events get friendly wording, noise and inherited names do not", () => {
  assert.equal(describeEvent("login.ok"), "signed in");
  assert.equal(describeEvent("change.request"), "asked for a change to their profile");
  assert.equal(describeEvent("login.failed"), null);
  assert.equal(describeEvent("shortlist.add"), null);
  assert.equal(describeEvent("toString"), null);
});

test("feed: every action in the query has wording", () => {
  assert.ok(FEED_ACTIONS.length > 0);
  assert.ok(FEED_ACTIONS.every((a) => describeEvent(a) !== null));
});
