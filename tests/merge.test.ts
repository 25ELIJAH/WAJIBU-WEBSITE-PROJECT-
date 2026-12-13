import { test } from "node:test";
import assert from "node:assert/strict";
import { mergedNote, mergedProfile, photoOffset, planShortlists } from "../src/lib/portal/merge";

test("mergedProfile fills empty fields, combines sectors, keeps the higher level", () => {
  const keep = { summary: "", registeredNumber: " ", sectors: "environment", complianceLevel: 2, featured: false };
  const drop = { summary: "Clean water.", registeredNumber: "123", sectors: "education,environment", complianceLevel: 4, featured: true };
  assert.deepEqual(mergedProfile(keep, drop), { summary: "Clean water.", registeredNumber: "123", sectors: "environment,education", complianceLevel: 4, featured: true });
});

test("mergedProfile never overwrites what the kept charity already has", () => {
  const keep = { summary: "Mine", registeredNumber: "A1", sectors: "", complianceLevel: 5, featured: false };
  const drop = { summary: "Theirs", registeredNumber: "B2", sectors: "orphanage", complianceLevel: 1, featured: false };
  const m = mergedProfile(keep, drop);
  assert.equal(m.summary, "Mine");
  assert.equal(m.registeredNumber, "A1");
  assert.equal(m.complianceLevel, 5);
  assert.equal(m.sectors, "orphanage");
});

test("mergedNote keeps both private notes without repeating one", () => {
  assert.equal(mergedNote("Met in May", "Ask about schools"), "Met in May / Ask about schools");
  assert.equal(mergedNote("", "Ask about schools"), "Ask about schools");
  assert.equal(mergedNote("Same", " Same "), "Same");
});

test("planShortlists drops companies that already shortlisted the kept charity", () => {
  const plan = planShortlists(["c1", "c2"], [
    { id: "s1", companyId: "c2" },
    { id: "s2", companyId: "c3" },
    { id: "s3", companyId: "c3" },
  ]);
  assert.deepEqual(plan, { move: ["s2"], remove: ["s1", "s3"] });
});

test("photoOffset places moved photos after the kept charity's own", () => {
  assert.equal(photoOffset([]), 1000);
  assert.equal(photoOffset([0, 3, 7]), 1007);
});
