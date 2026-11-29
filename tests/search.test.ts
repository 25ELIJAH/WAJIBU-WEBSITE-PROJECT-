import { test } from "node:test";
import assert from "node:assert/strict";
import { normaliseOrgStatus, orgExportHref, orgListHref, orgWhere } from "../src/lib/portal/search";

test("org list: unknown status values are ignored", () => {
  assert.equal(normaliseOrgStatus("draft"), "draft");
  assert.equal(normaliseOrgStatus("published"), "published");
  assert.equal(normaliseOrgStatus("suspended"), "suspended");
  assert.equal(normaliseOrgStatus("hacked"), null);
  assert.equal(normaliseOrgStatus("toString"), null); // inherited object keys must not count
  assert.equal(normaliseOrgStatus(undefined), null);
});

test("org list: filters become one database query, and the CSV link carries the same filters", () => {
  assert.deepEqual(orgWhere({}), {});
  assert.deepEqual(orgWhere({ type: "CHARITY" }), { type: "CHARITY" });
  assert.deepEqual(orgWhere({ type: "bogus" }), {}); // unknown types are ignored
  assert.deepEqual(orgWhere({ status: "draft" }), { charity: { is: { published: false } } });
  assert.deepEqual(orgWhere({ status: "never" }), { users: { some: {}, none: { lastLoginAt: { not: null } } } });
  assert.equal((orgWhere({ q: "  hope " }) as { OR: unknown[] }).OR.length, 2);
  assert.deepEqual(orgWhere({ q: "   " }), {}); // blank search is no filter
  assert.equal(normaliseOrgStatus("never"), "never");
  assert.equal(orgExportHref({ type: "CHARITY", status: "draft", q: "Hope" }), "/api/portal/organisations?type=CHARITY&status=draft&q=Hope");
  assert.equal(orgExportHref({}), "/api/portal/organisations");
});

test("org list: links keep only the filters that are set and escape the search text", () => {
  assert.equal(orgListHref({}), "/admin/organisations");
  assert.equal(orgListHref({ type: "CHARITY" }), "/admin/organisations?type=CHARITY");
  assert.equal(orgListHref({ type: "CHARITY", status: "draft", q: "Hope & Co" }), "/admin/organisations?type=CHARITY&status=draft&q=Hope+%26+Co");
  assert.equal(orgListHref({ type: null, status: null, q: "" }), "/admin/organisations");
});
