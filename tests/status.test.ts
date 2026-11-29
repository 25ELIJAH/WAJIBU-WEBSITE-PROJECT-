import { test } from "node:test";
import assert from "node:assert/strict";
import { allRequiredOk, statusChecks } from "../src/lib/portal/status";

const good = { DATABASE_URL: "postgresql://x", SESSION_SECRET: "x".repeat(40), NEXT_PUBLIC_SITE_URL: "https://wajibu.uk", RESEND_API_KEY: "re_abc" };

test("status: a fully configured site passes every required check", () => {
  const checks = statusChecks(good, true);
  assert.equal(allRequiredOk(checks), true);
  assert.equal(checks.find((c) => c.id === "digest")!.ok, false); // optional, informs only
});

test("status: missing email or a weak secret is flagged", () => {
  assert.equal(allRequiredOk(statusChecks({ ...good, RESEND_API_KEY: "" }, true)), false);
  assert.equal(allRequiredOk(statusChecks({ ...good, SESSION_SECRET: "short" }, true)), false);
  assert.equal(allRequiredOk(statusChecks(good, false)), false);
});

test("status: never exposes a secret value in labels or hints", () => {
  const text = JSON.stringify(statusChecks({ ...good, CRON_SECRET: "topsecretvalue" }, true));
  assert.ok(!text.includes("topsecretvalue"));
  assert.ok(!text.includes("re_abc"));
  assert.ok(!text.includes("postgresql://x"));
});
