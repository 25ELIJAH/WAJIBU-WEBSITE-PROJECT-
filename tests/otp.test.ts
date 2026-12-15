import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanCode, codeMode, digest, maskEmail, newCode, sameDigest } from "../src/lib/portal/otp";

const key = new TextEncoder().encode("test-key-test-key-test-key-test-key-1234");

test("otp: codes are six digits and vary", () => {
  const seen = new Set(Array.from({ length: 40 }, newCode));
  assert.ok(seen.size > 20);
  for (const c of seen) assert.match(c, /^\d{6}$/);
});

test("otp: typed codes are cleaned to digits", () => {
  assert.equal(cleanCode(" 123 456 "), "123456");
  assert.equal(cleanCode("12-34-56"), "123456");
  assert.equal(cleanCode("1234567890"), "123456");
});

test("otp: a fingerprint only matches the same person, purpose and code", () => {
  const a = digest(key, "user1", "signin", "123456");
  assert.ok(sameDigest(a, digest(key, "user1", "signin", "123456")));
  assert.ok(!sameDigest(a, digest(key, "user2", "signin", "123456")));
  assert.ok(!sameDigest(a, digest(key, "user1", "disable", "123456")));
  assert.ok(!sameDigest(a, digest(key, "user1", "signin", "123457")));
  assert.ok(!sameDigest(a, "short"));
});

test("otp: the address shown on screen is masked", () => {
  assert.equal(maskEmail("easterjames420@gmail.com"), "ea" + "•".repeat(12) + "@gmail.com");
  assert.ok(!maskEmail("ab@x.com").startsWith("ab@"));
});

test("otp: everyone is asked for a code once email is set up; on screen only on a local computer", () => {
  assert.deepEqual(codeMode({ RESEND_API_KEY: "x", VERCEL: "1" }), { everyone: true, onScreen: false });
  assert.deepEqual(codeMode({ DATABASE_URL: "file:./dev.db" }), { everyone: true, onScreen: true });
  assert.deepEqual(codeMode({ VERCEL: "1", DATABASE_URL: "file:./dev.db" }), { everyone: false, onScreen: false });
  assert.deepEqual(codeMode({ DATABASE_URL: "postgres://x" }), { everyone: false, onScreen: false });
  assert.deepEqual(codeMode({ RESEND_API_KEY: "x", SIGNIN_CODE: "off" }), { everyone: false, onScreen: false });
});
