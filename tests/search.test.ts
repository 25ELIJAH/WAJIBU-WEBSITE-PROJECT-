import { test } from "node:test";
import assert from "node:assert/strict";
import { normaliseOrgStatus, orgListHref } from "../src/lib/portal/search";

test("org list: unknown status values are ignored", () => {
  assert.equal(normaliseOrgStatus("draft"), "draft");
  assert.equal(normaliseOrgStatus("published"), "published");
  assert.equal(normaliseOrgStatus("suspended"), "suspended");
  assert.equal(normaliseOrgStatus("hacked"), null);
  assert.equal(normaliseOrgStatus("toString"), null); // inherited object keys must not count
  assert.equal(normaliseOrgStatus(undefined), null);
});

test("org list: links keep only the filters that are set and escape the search text", () => {
  assert.equal(orgListHref({}), "/admin/organisations");
  assert.equal(orgListHref({ type: "CHARITY" }), "/admin/organisations?type=CHARITY");
  assert.equal(orgListHref({ type: "CHARITY", status: "draft", q: "Hope & Co" }), "/admin/organisations?type=CHARITY&status=draft&q=Hope+%26+Co");
  assert.equal(orgListHref({ type: null, status: null, q: "" }), "/admin/organisations");
});
