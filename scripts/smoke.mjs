// Smoke test: starts the portal locally against the LOCAL (SQLite) database, loads demo data, signs in as demo
// users by forging a session cookie, and checks that the main pages respond as expected.
// Usage: npm run smoke   (never run it against a production database; it refuses to)
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import { SignJWT } from "jose";
import { PrismaClient } from "@prisma/client";

const PORT = 3100;
const BASE = `http://localhost:${PORT}`;
const SECRET = "smoke-test-secret-smoke-test-secret-0123456789";
const isWin = process.platform === "win32";

function envValue(name) {
  if (process.env[name]) return process.env[name];
  try {
    const m = fs.readFileSync(".env", "utf8").match(new RegExp(`^${name}=(.*)$`, "m"));
    return m ? m[1].trim().replace(/^["']|["']$/g, "") : "";
  } catch {
    return "";
  }
}

if (/^postgres/i.test(envValue("DATABASE_URL"))) {
  console.error("Refusing to run: DATABASE_URL points at Postgres. The smoke test only runs against the local SQLite database.");
  process.exit(2);
}

const results = [];
function check(name, ok, extra = "") {
  results.push({ name, ok });
  console.log(`${ok ? "  ok  " : " FAIL "} ${name}${!ok && extra ? ` (${extra})` : ""}`);
}

const run = (cmd) => spawnSync(cmd, { shell: true, stdio: "inherit" });

async function token(uid) {
  return new SignJWT({ uid }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("1h").sign(new TextEncoder().encode(SECRET));
}

async function get(path, cookie) {
  const res = await fetch(BASE + path, { redirect: "manual", headers: cookie ? { cookie: `wajibu_session=${cookie}` } : {} });
  const buf = Buffer.from(await res.arrayBuffer());
  return { status: res.status, headers: res.headers, text: buf.toString("utf8"), buf };
}

/** A small structural accessibility lint for server-rendered HTML. It finds common mistakes, not every problem. */
function a11yIssues(html) {
  const issues = [];
  const h1 = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) issues.push(`${h1} <h1> headings (want 1)`);
  if (!/<main[^>]*\bid="main"/.test(html)) issues.push("no <main id=main>");
  if (!/<html[^>]*\blang="/.test(html)) issues.push("no lang on <html>");
  for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(m[0])) issues.push("image without alt");
  for (const m of html.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) {
    const attrs = m[2];
    const type = (attrs.match(/\btype="([^"]*)"/) ?? [])[1] ?? "text";
    if (["hidden", "submit", "button", "image", "reset"].includes(type)) continue;
    if (/aria-label(ledby)?=/.test(attrs)) continue;
    const id = (attrs.match(/\bid="([^"]*)"/) ?? [])[1];
    if (id && new RegExp(`<label[^>]*\\bfor="${id}"`).test(html)) continue;
    const before = html.slice(0, m.index);
    if (before.lastIndexOf("<label") > before.lastIndexOf("</label>")) continue; // wrapped in a label
    issues.push(`unlabelled ${m[1]}${id ? " #" + id : ""}`);
  }
  for (const m of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
    if (!/aria-label=/.test(m[1]) && !m[2].replace(/<[^>]*>/g, "").trim()) issues.push("button without a name");
  }
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    if (!/aria-label=/.test(m[1]) && !m[2].replace(/<[^>]*>/g, "").trim() && !/<img[^>]*alt="[^"]+"/.test(m[2])) issues.push("link without a name");
  }
  for (const m of html.matchAll(/<table\b[\s\S]*?<\/table>/g)) if (!/<th[\s>]/.test(m[0])) issues.push("table without headers");
  return [...new Set(issues)];
}

async function expectPage(label, path, cookie, status, contains) {
  try {
    const r = await get(path, cookie);
    const okStatus = r.status === status;
    const okText = !contains || r.text.includes(contains);
    check(label, okStatus && okText, !okStatus ? `status ${r.status}` : `missing "${contains}"`);
    if (okStatus && status === 200 && path !== "/" && (r.headers.get("content-type") ?? "").includes("text/html")) {
      const issues = a11yIssues(r.text);
      check(`accessibility: ${path}`, issues.length === 0, issues.join("; "));
    }
    return r;
  } catch (e) {
    check(label, false, String(e));
  }
}

let server;
function stopServer() {
  if (!server) return;
  if (isWin) spawnSync(`taskkill /pid ${server.pid} /T /F`, { shell: true, stdio: "ignore" });
  else server.kill("SIGTERM");
  server = null;
}

async function waitForServer() {
  for (let i = 0; i < 90; i++) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}

let prisma;
async function main() {
  console.log("Loading demo data...");
  if (run("npm run db:demo --silent").status !== 0) throw new Error("demo data failed");

  prisma = new PrismaClient();
  const find = (role) => prisma.user.findFirst({ where: { email: { endsWith: "@demo.wajibu.test" }, role } });
  const admin = await find("ADMIN");
  const company = await find("COMPANY");
  const charity = await find("CHARITY");
  if (!admin || !company || !charity) throw new Error("demo users missing");
  const org = await prisma.organisation.findFirst({ where: { name: { endsWith: "(Demo)" }, type: "CHARITY" } });
  const [ta, tc, th] = await Promise.all([token(admin.id), token(company.id), token(charity.id)]);
  await prisma.$disconnect();

  console.log("Starting the site on port " + PORT + "...");
  server = spawn("npx next dev -p " + PORT, { shell: true, stdio: "ignore", env: { ...process.env, SESSION_SECRET: SECRET } });
  if (!(await waitForServer())) throw new Error("the site did not start in time");

  console.log("\nPublic pages");
  await expectPage("home page", "/", null, 200);
  await expectPage("sign-in page", "/login", null, 200, "Sign in");
  await expectPage("help page", "/help", null, 200);
  await expectPage("data and privacy page", "/data-and-privacy", null, 200, "Data and privacy");
  await expectPage("request access page", "/request-access", null, 200, "Request access");
  const h = await expectPage("health check", "/api/health", null, 200);
  if (h) check("security headers present", !!h.headers.get("x-content-type-options") && !!h.headers.get("cross-origin-opener-policy"));
  await expectPage("digest endpoint refuses without secret", "/api/cron/digest", null, 401);

  console.log("\nSigned out");
  for (const p of ["/portal", "/admin", "/api/portal/backup", "/api/portal/my-data"]) {
    const r = await get(p);
    check(`${p} needs sign-in`, r.status === 307 || r.status === 302 || r.status === 401 || r.status === 403, `status ${r.status}`);
  }

  console.log("\nWAJIBU admin");
  for (const [p, t] of [
    ["/admin", null], ["/admin/organisations", null], ["/admin/connections", null], ["/admin/requests", null], ["/admin/import", null],
    ["/admin/reports", "Backup"], ["/admin/status", null], ["/admin/activity", null], ["/admin/staff", null], ["/admin/sectors", null],
    ["/admin/search?q=demo", null], ["/admin/announce", null],
  ]) await expectPage(p, p, ta, 200, t);
  if (org) {
    await expectPage("an organisation page", `/admin/organisations/${org.id}`, ta, 200);
    await expectPage("preview as a company", `/admin/organisations/${org.id}/preview`, ta, 200, "Preview");
    await expectPage("merge page", `/admin/organisations/${org.id}/merge`, ta, 200, "Merge");
  }
  if (org) {
    const cp = await get(`/api/portal/org-copy/${org.id}`, ta);
    check("organisation copy is JSON", cp.status === 200 && cp.text.includes("\"organisation\""), `status ${cp.status}`);
    const cpc = await get(`/api/portal/org-copy/${org.id}`, tc);
    check("company cannot download an organisation copy", cpc.status === 403, `status ${cpc.status}`);
  }
  const zip = await get("/api/portal/backup", ta);
  check("backup is a ZIP", zip.status === 200 && zip.buf.subarray(0, 2).toString() === "PK", `status ${zip.status}`);

  console.log("\nCompany");
  await expectPage("/portal", "/portal", tc, 200);
  await expectPage("/portal/directory", "/portal/directory", tc, 200);
  await expectPage("/portal/account", "/portal/account", tc, 200, "Weekly summary");
  await expectPage("/portal/shortlist.csv", "/api/portal/shortlist", tc, 200, "charity");
  const md = await get("/api/portal/my-data", tc);
  check("my-data is JSON", md.status === 200 && md.text.trim().startsWith("{"), `status ${md.status}`);
  const notAdmin = await get("/admin", tc);
  check("company cannot open /admin", notAdmin.status !== 200, `status ${notAdmin.status}`);
  const noBackup = await get("/api/portal/backup", tc);
  check("company cannot download backup", noBackup.status === 403, `status ${noBackup.status}`);

  console.log("\nCharity");
  await expectPage("/portal", "/portal", th, 200, "Interest in the last 30 days");
  await expectPage("/portal/account", "/portal/account", th, 200);
  const cmd = await get("/api/portal/my-data", th);
  check("charity my-data is JSON", cmd.status === 200 && cmd.text.trim().startsWith("{"), `status ${cmd.status}`);
  const noShort = await get("/api/portal/shortlist", th);
  check("charity cannot download a shortlist", noShort.status === 403, `status ${noShort.status}`);
}

try {
  await main();
} catch (e) {
  check("setup", false, String(e?.message ?? e));
} finally {
  stopServer();
  try { await prisma?.$disconnect(); } catch {}
  console.log("\nRemoving demo data...");
  run("npm run db:demo:clean --silent");
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
process.exit(failed.length ? 1 : 0);
