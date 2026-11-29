import { test } from "node:test";
import assert from "node:assert/strict";
import nextConfig from "../next.config";

test("security headers are sent on every page", async () => {
  const rules = await nextConfig.headers!();
  const all = rules.find((r) => r.source === "/:path*")!;
  const keys = new Set(all.headers.map((h) => h.key));
  for (const k of ["X-Content-Type-Options", "X-Frame-Options", "Strict-Transport-Security", "Referrer-Policy", "Permissions-Policy", "Cross-Origin-Opener-Policy"]) {
    assert.ok(keys.has(k), `missing ${k}`);
  }
  assert.equal(nextConfig.poweredByHeader, false);
});
