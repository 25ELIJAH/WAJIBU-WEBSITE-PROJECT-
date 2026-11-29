import { test } from "node:test";
import assert from "node:assert/strict";
import { accessRequestBlocked } from "../src/lib/portal/limits";

test("access requests: normal use is allowed", () => {
  assert.equal(accessRequestBlocked(0, 0), false);
  assert.equal(accessRequestBlocked(2, 19), false);
});

test("access requests: the same email is limited to three a day", () => {
  assert.equal(accessRequestBlocked(3, 0), true);
  assert.equal(accessRequestBlocked(10, 1), true);
});

test("access requests: a flood from many different emails is stopped site-wide", () => {
  assert.equal(accessRequestBlocked(0, 20), true);
  assert.equal(accessRequestBlocked(0, 500), true);
});
