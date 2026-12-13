import { test } from "node:test";
import assert from "node:assert/strict";
import { base32Decode, base32Encode, codeForStep, hashRecovery, matchStep, newRecoveryCodes, newSecret, open, seal, stepAt } from "../src/lib/portal/totp";

// The published RFC 6238 test secret
const SECRET = base32Encode(Buffer.from("12345678901234567890"));

test("codes match the RFC 6238 test values", () => {
  for (const [seconds, code] of [[59, "287082"], [1111111109, "081804"], [1234567890, "005924"], [2000000000, "279037"]] as const) {
    assert.equal(codeForStep(SECRET, stepAt(seconds * 1000)), code);
  }
});

test("base32 round-trips", () => {
  assert.equal(base32Decode(SECRET).toString(), "12345678901234567890");
  assert.equal(base32Decode(newSecret()).length, 20);
});

test("a code is accepted one step either side, once, and not otherwise", () => {
  const now = 1_700_000_000_000;
  const step = stepAt(now);
  assert.equal(matchStep(SECRET, codeForStep(SECRET, step - 1), 0, now), step - 1);
  assert.equal(matchStep(SECRET, codeForStep(SECRET, step + 1), 0, now), step + 1);
  assert.equal(matchStep(SECRET, codeForStep(SECRET, step - 3), 0, now), null);
  assert.equal(matchStep(SECRET, codeForStep(SECRET, step), step, now), null, "already used");
  assert.equal(matchStep(SECRET, "12345", 0, now), null);
});

test("recovery codes are distinct and compared without dashes or case", () => {
  const codes = newRecoveryCodes();
  assert.equal(new Set(codes).size, 8);
  assert.match(codes[0], /^[A-Z2-7]{5}-[A-Z2-7]{5}$/);
  assert.equal(hashRecovery(codes[0]), hashRecovery(codes[0].toLowerCase().replace("-", " ")));
});

test("the stored secret only opens with the same key", () => {
  const sealed = seal(SECRET, "key one");
  assert.ok(!sealed.includes(SECRET));
  assert.equal(open(sealed, "key one"), SECRET);
  assert.equal(open(sealed, "key two"), null);
});
