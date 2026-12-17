import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { IDLE_SECONDS, isIdle, lastSeen, signSeen } from "../src/lib/portal/idle";
import { passwordLeaked } from "../src/lib/portal/leaked";
import { passwordProblem } from "../src/lib/portal/password";

const key = new TextEncoder().encode("test-secret-test-secret-test-secret");
const session = { uid: "u1", iat: 1_000_000 };

test("a session is idle only after 30 minutes without activity", () => {
  assert.equal(isIdle(1000, 1000 + IDLE_SECONDS), false);
  assert.equal(isIdle(1000, 1000 + IDLE_SECONDS + 1), true);
});

test("activity counts only for the session it was recorded on", async () => {
  const later = session.iat + 5000;
  const seen = await signSeen(session, key, later);
  assert.equal(await lastSeen(session, seen, key), later);
  assert.equal(await lastSeen({ uid: "u2", iat: session.iat }, seen, key), session.iat);
  assert.equal(await lastSeen({ uid: "u1", iat: session.iat + 1 }, seen, key), session.iat + 1);
  assert.equal(await lastSeen(session, "forged", key), session.iat);
  assert.equal(await lastSeen(session, undefined, key), session.iat);
});

test("passwords under 12 characters are refused", () => {
  assert.ok(passwordProblem("Elevenchar1"));
  assert.equal(passwordProblem("Twelvechars1"), null);
});

test("leaked passwords are recognised from the range answer, sending only five characters", async () => {
  const hash = createHash("sha1").update("Leaked-Example-1").digest("hex").toUpperCase();
  let asked = "";
  const answer = (body: string) => (async (url: unknown) => ((asked = String(url)), new Response(body))) as typeof fetch;
  assert.equal(await passwordLeaked("Leaked-Example-1", answer(`${hash.slice(5)}:42`)), true);
  assert.equal(asked, `https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`);
  assert.equal(await passwordLeaked("Leaked-Example-1", answer(`${hash.slice(5)}:0`)), false);
  assert.equal(await passwordLeaked("Leaked-Example-1", (async () => { throw new Error("offline"); }) as typeof fetch), false);
});
