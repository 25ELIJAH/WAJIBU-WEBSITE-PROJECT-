import { test } from "node:test";
import assert from "node:assert/strict";
import { adminDigest, charityDigest, companyDigest } from "../src/lib/portal/digest";

const O = "https://wajibu.uk";

test("digests: nothing to report means no email", () => {
  assert.equal(companyDigest("A", O, { newCharities: 0, fits: [] }), null);
  assert.equal(charityDigest("A", O, { viewers: 0, shortlists: 0 }), null);
  assert.equal(adminDigest("A", O, { staleConns: 0, readyDrafts: 0, neverSignedIn: 0, pendingRequests: 0 }), null);
});

test("company digest: counts, suggestions and an opt-out line", () => {
  const d = companyDigest("Northbridge", O, { newCharities: 2, fits: [{ name: "Green Canopy", because: ["environment"] }] })!;
  assert.match(d.text, /2 new charities have joined/);
  assert.match(d.text, /Green Canopy \(environment\)/);
  assert.match(d.text, /To stop it, turn it off/);
  assert.match(companyDigest("A", O, { newCharities: 1, fits: [] })!.text, /1 new charity has joined/);
});

test("charity digest: reveals counts only, never who", () => {
  const d = charityDigest("Hope", O, { viewers: 3, shortlists: 1 })!;
  assert.match(d.text, /3 companies viewed your profile and 1 company shortlisted it/);
  assert.match(d.text, /names stay private/);
  assert.match(charityDigest("H", O, { viewers: 1, shortlists: 0 })!.text, /1 company viewed your profile\./);
});

test("admin digest: lists only the items that apply", () => {
  const d = adminDigest("Sam", O, { staleConns: 2, readyDrafts: 0, neverSignedIn: 1, pendingRequests: 0 })!;
  assert.match(d.text, /2 connection requests have waited/);
  assert.match(d.text, /1 organisation has never signed in/);
  assert.doesNotMatch(d.text, /ready to publish/);
});
