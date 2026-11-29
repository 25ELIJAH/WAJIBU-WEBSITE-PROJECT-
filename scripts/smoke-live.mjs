// Read-only check of a deployed site. It signs in as nobody and changes nothing: public pages, security headers,
// and that protected pages and downloads turn visitors away.
// Usage: npm run smoke:live            (checks https://wajibu-blush.vercel.app)
//        npm run smoke:live -- https://wajibu.uk
const base = (process.argv[2] ?? "https://wajibu-blush.vercel.app").replace(/\/$/, "");
let failed = 0;
const check = (name, ok, extra = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "  ok  " : " FAIL "} ${name}${!ok && extra ? ` (${extra})` : ""}`);
};
const get = async (path) => {
  const res = await fetch(base + path, { redirect: "manual" });
  return { status: res.status, headers: res.headers, text: await res.text() };
};

console.log(`Checking ${base}\n`);
try {
  const h = await get("/api/health");
  check("health check is ok", h.status === 200 && h.text.includes('"ok"'), `status ${h.status}`);
  check("security headers present", !!h.headers.get("x-content-type-options") && !!h.headers.get("cross-origin-opener-policy") && !!h.headers.get("strict-transport-security"));

  for (const [path, text] of [["/", null], ["/login", "Sign in"], ["/help", null], ["/data-and-privacy", "Data and privacy"], ["/request-access", "Request access"], ["/privacy", null]]) {
    const r = await get(path);
    check(`${path} loads`, r.status === 200 && (!text || r.text.includes(text)), `status ${r.status}`);
  }

  for (const path of ["/portal", "/admin", "/admin/organisations", "/portal/directory", "/api/portal/backup", "/api/portal/my-data", "/api/portal/shortlist", "/api/portal/org-copy/abcdefghijklmnopqrstu"]) {
    const r = await get(path);
    check(`${path} turns visitors away`, [307, 302, 303, 401, 403].includes(r.status), `status ${r.status}`);
  }

  const cron = await get("/api/cron/digest");
  check("digest endpoint refuses without the secret", cron.status === 401, `status ${cron.status}`);

  const missing = await get("/portal-does-not-exist");
  check("an unknown page is a clean 404", missing.status === 404, `status ${missing.status}`);

  const bad = await get("/login?error=%3Cscript%3Ealert(1)%3C/script%3E");
  check("sign-in page does not echo markup from the URL", bad.status === 200 && !bad.text.includes("<script>alert(1)</script>"), `status ${bad.status}`);
} catch (e) {
  failed++;
  console.log(` FAIL  could not reach the site (${e?.message ?? e})`);
}
console.log(failed ? `\n${failed} check(s) failed.` : "\nAll checks passed.");
process.exit(failed ? 1 : 0);
