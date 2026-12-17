// Smoke test: starts the portal locally against the LOCAL (SQLite) database, loads demo data, signs in as demo
// users by forging a session cookie, and checks that the main pages respond as expected.
// Usage: npm run smoke   (never run it against a production database; it refuses to)
import { spawn, spawnSync } from "node:child_process";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import { SignJWT } from "jose";
import { PrismaClient } from "@prisma/client";

const PORT = 3100;
const BASE = `http://localhost:${PORT}`;
const SECRET = "smoke-test-secret-smoke-test-secret-0123456789";
const isWin = process.platform === "win32";
const LOAD = process.argv.includes("--load"); // npm run smoke:load: add a few hundred organisations and time the heavy pages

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

async function token(uid, ageSeconds = 0) {
  return new SignJWT({ uid }).setProtectedHeader({ alg: "HS256" }).setIssuedAt(Math.floor(Date.now() / 1000) - ageSeconds).setExpirationTime("1h").sign(new TextEncoder().encode(SECRET));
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

const decode = (v) => v.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

/** The forms on a page with their pre-filled fields (including the hidden server-action fields). */
function parseForms(html) {
  return [...html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/g)].map((m) => {
    const fields = [];
    for (const i of m[1].matchAll(/<input\b[^>]*>/g)) {
      const name = (i[0].match(/\bname="([^"]*)"/) ?? [])[1];
      const type = (i[0].match(/\btype="([^"]*)"/) ?? [])[1] ?? "text";
      if (!name || ["submit", "button", "checkbox"].includes(type)) continue;
      fields.push([decode(name), decode((i[0].match(/\bvalue="([^"]*)"/) ?? [])[1] ?? "")]);
    }
    return { fields, html: m[1] };
  });
}

/** Submits a form the way a browser without JavaScript would, as a signed-in user. Returns status and redirect target. */
async function submitForm(path, cookie, pick, extra = {}) {
  const page = await get(path, cookie);
  const form = parseForms(page.text).find(pick);
  if (!form) return { status: 0, location: "", missing: true };
  const fd = new FormData();
  for (const [k, v] of form.fields) fd.append(k, v);
  for (const [k, v] of Object.entries(extra)) {
    fd.delete(k);
    for (const one of [v].flat()) {
      if (one instanceof Blob) fd.append(k, one, "upload.csv");
      else fd.append(k, one);
    }
  }
  const res = await fetch(BASE + path, { method: "POST", body: fd, redirect: "manual", headers: { cookie: `wajibu_session=${cookie}` } });
  return { status: res.status, location: res.headers.get("location") ?? "" };
}
const redirected = (r) => r.status >= 300 && r.status < 400;

let server;
let serverLog = "";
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
const rid = () => "ld" + [...Array(22)].map(() => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

/** Adds a realistic volume of demo-named data (removed again by db:demo:clean). */
async function seedLoad(company) {
  const sectors = ["environment", "social-welfare", "education", "orphanage"];
  const charities = Array.from({ length: 300 }, (_, i) => ({ id: rid(), pid: rid(), i }));
  const companies = Array.from({ length: 60 }, (_, i) => ({ id: rid(), pid: rid(), i }));
  await prisma.organisation.createMany({
    data: [
      ...charities.map((c) => ({ id: c.id, type: "CHARITY", name: `Load Charity ${c.i} (Demo)`, country: ["Kenya", "Uganda", "Ghana", "UK"][c.i % 4] })),
      ...companies.map((c) => ({ id: c.id, type: "COMPANY", name: `Load Company ${c.i} (Demo)`, country: "UK" })),
    ],
  });
  await prisma.charityProfile.createMany({
    data: charities.map((c) => ({ id: c.pid, organisationId: c.id, registeredNumber: "LD" + c.i, summary: "A load-test charity working on community projects. ".repeat(4), sectors: sectors[c.i % 4], complianceLevel: c.i % 6, published: c.i % 5 !== 0, featured: c.i % 40 === 0 })),
  });
  await prisma.companyProfile.createMany({ data: companies.map((c) => ({ id: c.pid, organisationId: c.id, industry: "Services", values: "We care about education and the environment." })) });
  const pairs = [];
  for (let i = 0; i < 800; i++) pairs.push({ co: companies[i % 60], ch: charities[(i * 7) % 300], i });
  for (const part of chunks(pairs, 200)) {
    await prisma.connection.createMany({ data: part.map((p) => ({ companyId: p.co.id, charityId: p.ch.pid, status: ["NEW", "IN_PROGRESS", "CLOSED"][p.i % 3], note: "Load test", createdAt: new Date(Date.now() - (p.i % 20) * 86400000) })) });
  }
  const seen = new Set();
  const views = [];
  for (let i = 0; i < 3000; i++) views.push({ charityId: charities[i % 300].pid, companyId: companies[i % 60].id, createdAt: new Date(Date.now() - (i % 25) * 86400000) });
  for (const part of chunks(views, 500)) await prisma.profileView.createMany({ data: part });
  const shorts = [];
  for (let i = 0; i < 40; i++) shorts.push({ companyId: company.organisationId, charityId: charities[i * 5 + 1].pid });
  for (const c of companies) for (let k = 0; k < 5; k++) { const ch = charities[(c.i * 5 + k) % 300].pid; const key = c.id + ch; if (!seen.has(key)) { seen.add(key); shorts.push({ companyId: c.id, charityId: ch }); } }
  await prisma.shortlist.createMany({ data: shorts });
  await prisma.auditLog.createMany({ data: Array.from({ length: 3000 }, (_, i) => ({ action: ["login.ok", "connection.request", "org.update"][i % 3], detail: "load", createdAt: new Date(Date.now() - i * 600000) })) });
  console.log("Added 300 charities, 60 companies, 800 connection requests, 3000 profile views, 3000 activity entries.");
}

async function timePages(ta, tc) {
  console.log("\nPage timings with the extra data (second request, so the first compile is not counted)");
  const pages = [
    [ta, "/admin"], [ta, "/admin/organisations"], [ta, "/admin/organisations?q=Load"], [ta, "/admin/organisations?sort=quality"],
    [ta, "/admin/connections"], [ta, "/admin/reports"], [ta, "/admin/activity"], [ta, "/admin/search?q=load"], [ta, "/admin/status"],
    [ta, "/api/portal/backup"], [tc, "/portal"], [tc, "/portal/directory"], [tc, "/portal/compare"], [tc, "/api/portal/shortlist"],
  ];
  for (const [cookie, path] of pages) {
    try {
      await get(path, cookie);
      const t0 = Date.now();
      const r = await get(path, cookie);
      const ms = Date.now() - t0;
      check(`${path} in ${ms} ms`, r.status === 200 && ms < 3000, r.status !== 200 ? `status ${r.status}` : "slower than 3 s");
    } catch (e) {
      check(path, false, String(e));
    }
  }
}

async function formTests({ ta, tc, company, charity }) {
  console.log("\nForm actions");
  const demo = { organisation: { name: { endsWith: "(Demo)" } } };
  const free = await prisma.charityProfile.findMany({
    where: { ...demo, published: true, shortlisted: { none: { companyId: company.organisationId } }, connections: { none: { companyId: company.organisationId } } },
    include: { organisation: true },
    take: 3,
  });
  if (free.length < 2) { check("form tests need two untouched demo charities", false, `found ${free.length}`); return; }
  const [c1, c2, c3] = free;

  // company: add to shortlist
  const add = await submitForm(`/portal/charity/${c1.id}`, tc, (f) => f.fields.some(([k, v]) => k === "charityId" && v === c1.id));
  const listed = await prisma.shortlist.findFirst({ where: { companyId: company.organisationId, charityId: c1.id } });
  check("company can add a charity to the shortlist", redirected(add) && !!listed, `status ${add.status}${add.missing ? ", form not found" : ""}`);

  // company: a private note on the shortlist, which no WAJIBU screen or export shows
  const saved = await submitForm("/portal", tc, (f) => f.fields.some(([k, v]) => k === "noteCharityId" && v === c1.id), { shortlistNote: "[smoke] private note" });
  const noted = await prisma.shortlist.findFirst({ where: { companyId: company.organisationId, charityId: c1.id } });
  check("company can save a shortlist note", redirected(saved) && noted?.note === "[smoke] private note", `status ${saved.status}${saved.missing ? ", form not found" : ""}`);
  check("the note shows on the company dashboard", (await get("/portal", tc)).text.includes("[smoke] private note"));
  const exported = await Promise.all([`/api/portal/org-copy/${company.organisationId}`, `/admin/organisations/${company.organisationId}/preview`].map((p) => get(p, ta)));
  check("WAJIBU screens do not show the note", exported.every((r) => !r.text.includes("[smoke] private note")));

  // company: ask WAJIBU to connect (from the compare page)
  const q = `charityId=${c1.id}&charityId=${c2.id}`;
  const conn = await submitForm(`/portal/compare?${q}`, tc, (f) => f.html.includes('name="note"') || f.fields.some(([k, v]) => k === "charityId" && v === c2.id && f.html.includes("Connect")), { note: "[smoke] hello" });
  const made = await prisma.connection.findFirst({ where: { companyId: company.organisationId, charityId: c2.id } });
  check("company can request a connection", redirected(conn) && !!made, `status ${conn.status}${conn.missing ? ", form not found" : ""}`);

  // admin: a status change and an internal note are both recorded; the company never sees the note
  if (made) {
    const up = await submitForm("/admin/connections", ta, (f) => f.fields.some(([k, v]) => k === "connectionId" && v === made.id), { status: "IN_PROGRESS", adminNote: "[smoke] internal only" });
    const events = await prisma.connectionEvent.findMany({ where: { connectionId: made.id }, orderBy: { createdAt: "asc" } });
    check("connection changes are recorded", redirected(up) && events.map((e) => e.kind).sort().join() === "NOTE,STATUS", `status ${up.status}, ${events.length} entries`);
    check("admin sees the history", (await get("/admin/connections", ta)).text.includes("Status changed to In progress"));
    check("company cannot see the internal note", !(await get("/portal", tc)).text.includes("[smoke] internal only"));
  }

  // charity user must not be able to shortlist
  const th2 = await token(charity.id);
  const forbidden = await submitForm(`/portal/charity/${c1.id}`, th2, (f) => f.fields.some(([k]) => k === "charityId"));
  check("a charity login has no shortlist form", forbidden.missing === true || forbidden.status === 404 || redirected(forbidden), `status ${forbidden.status}`);

  // admin: announcement, then the daily limit
  let sentOk = 0;
  for (let i = 0; i < 3; i++) {
    const r = await submitForm("/admin/announce?to=charities", ta, (f) => f.html.includes('name="subject"'), { subject: "[smoke] announcement", message: "Testing.", confirm: "yes" });
    if (redirected(r) && r.location.includes("sent=")) sentOk++;
  }
  const note = await prisma.notification.findFirst({ where: { userId: charity.id, title: "[smoke] announcement" } });
  check("admin announcement reaches charities", sentOk === 3 && !!note, `sent ${sentOk}/3`);
  const limited = await submitForm("/admin/announce?to=charities", ta, (f) => f.html.includes('name="subject"'), { subject: "[smoke] announcement", message: "Testing.", confirm: "yes" });
  check("fourth announcement in a day is refused", redirected(limited) && limited.location.includes("error=limit"), limited.location);
  const noConfirm = await submitForm("/admin/announce?to=charities", ta, (f) => f.html.includes('name="subject"'), { subject: "[smoke] nope", message: "Testing." });
  check("announcement needs the confirmation tick", !(await prisma.notification.findFirst({ where: { title: "[smoke] nope" } })), noConfirm.location);

  // admin: merge a duplicate into another charity (c3 is merged away; its connections would move)
  if (c3) {
    const keep = c1;
    const mergePage = `/admin/organisations/${keep.organisationId}/merge?from=${c3.organisationId}`;
    const wrong = await submitForm(mergePage, ta, (f) => f.fields.some(([k]) => k === "dropId"), { confirm: "wrong name" });
    const stillThere = await prisma.organisation.findUnique({ where: { id: c3.organisationId } });
    check("merge needs the duplicate's name typed", redirected(wrong) && wrong.location.includes("error=confirm") && !!stillThere, wrong.location);
    const ok = await submitForm(mergePage, ta, (f) => f.fields.some(([k]) => k === "dropId"), { confirm: c3.organisation.name });
    const gone = await prisma.organisation.findUnique({ where: { id: c3.organisationId } });
    check("merge removes the duplicate", redirected(ok) && ok.location.includes("msg=merged") && !gone, ok.location);
  }
}

async function moreFormTests({ ta, company, charity }) {
  console.log("\nMore form actions");

  // charity: request a change to its profile
  const tch = await token(charity.id);
  const change = await submitForm("/portal", tch, (f) => f.html.includes('name="change"'), { change: "[smoke] please update our summary" });
  const logged = await prisma.auditLog.findFirst({ where: { action: "change.request", actorId: charity.id } });
  check("charity can request a profile change", redirected(change) && change.location.includes("msg=changesent") && !!logged, change.location || `status ${change.status}`);

  // admin: bulk suspend and re-activate a demo company
  const other = await prisma.organisation.findFirst({ where: { type: "COMPANY", name: { endsWith: "(Demo)" }, NOT: { id: company.organisationId } } });
  if (other) {
    const list = "/admin/organisations?type=COMPANY";
    const pick = (f) => f.html.includes('name="bulk"');
    const susp = await submitForm(list, ta, pick, { bulk: "suspend", orgId: [other.id] });
    const after = await prisma.organisation.findUnique({ where: { id: other.id } });
    check("bulk suspend works", redirected(susp) && after?.status !== "APPROVED", susp.location);
    const act = await submitForm(list, ta, pick, { bulk: "activate", orgId: [other.id] });
    const back = await prisma.organisation.findUnique({ where: { id: other.id } });
    check("bulk activate works", redirected(act) && back?.status === "APPROVED", act.location);
    const none = await submitForm(list, ta, pick, { bulk: "suspend" });
    check("bulk with nothing ticked changes nothing", redirected(none) && none.location.includes("msg=bulknone"), none.location);
  } else check("bulk actions need a spare demo company", false, "none found");

  // admin: import check changes nothing, then a real import adds the charity
  const csv = new Blob(["name,country,summary\nSmoke Test Charity (Demo),Kenya,A short test summary.\n"], { type: "text/csv" });
  const imp = (mode) => submitForm("/admin/import", ta, (f) => f.html.includes('name="csv"'), { csv, mode });
  const checked = await imp("check");
  const afterCheck = await prisma.organisation.findFirst({ where: { name: "Smoke Test Charity (Demo)" } });
  check("import check saves nothing", redirected(checked) && !afterCheck, checked.location);
  const imported = await imp("import");
  const afterImport = await prisma.organisation.findFirst({ where: { name: "Smoke Test Charity (Demo)" } });
  check("import adds the charity as a draft", redirected(imported) && !!afterImport, imported.location);

  // sign out everywhere ends the session
  const second = await prisma.user.findFirst({ where: { role: "CHARITY", email: { endsWith: "@demo.wajibu.test" }, NOT: { id: charity.id } } });
  if (second) {
    const t2 = await token(second.id, 10); // issued 10 s ago: a session made in the same second as the cut-off is kept on purpose
    const before = await get("/portal", t2);
    const out = await submitForm("/portal/account", t2, (f) => f.html.includes("Sign out on all devices"));
    const after = await get("/portal", t2);
    check("sign out everywhere ends the session", before.status === 200 && redirected(out) && after.status >= 300 && after.status < 400, `before ${before.status}, after ${after.status}`);
  }
}

async function edgeTests({ ta, tc, company }) {
  console.log("\nEdge cases");
  const ghost = "cm0000000000000000000000x"; // a well-formed id that does not exist
  const notFound = async (label, path, cookie) => {
    const r = await get(path, cookie);
    check(label, r.status === 404, `status ${r.status}`);
  };
  await notFound("unknown charity id is a 404 for a company", `/portal/charity/${ghost}`, tc);
  await notFound("malformed charity id is a 404, not an error", "/portal/charity/not-an-id", tc);
  await notFound("unknown organisation is a 404 for admin", `/admin/organisations/${ghost}`, ta);
  await notFound("malformed organisation id is a 404", "/admin/organisations/zzz", ta);
  await notFound("preview of an unknown organisation is a 404", `/admin/organisations/${ghost}/preview`, ta);
  await notFound("merge page for an unknown organisation is a 404", `/admin/organisations/${ghost}/merge`, ta);

  const draft = await prisma.charityProfile.findFirst({ where: { published: false, organisation: { name: { endsWith: "(Demo)" } } } });
  if (draft) await notFound("an unpublished charity is hidden from companies", `/portal/charity/${draft.id}`, tc);

  for (const path of ["/portal/compare?charityId=%00&charityId=zzz", "/portal/directory?q=%00&sector=%25&country=%27", "/admin/organisations?type=x&status=y&q=%00&sort=%25", "/admin/search?q=%25", "/admin/search?q=%27%22", "/admin/connections?status=zzz&n=abc", "/admin/activity?area=nope"]) {
    const cookie = path.startsWith("/admin") ? ta : tc;
    const r = await get(path, cookie);
    check(`odd query is handled: ${path.slice(0, 48)}`, r.status === 200, `status ${r.status}`);
  }

  // sessions that must not work
  const secret = new TextEncoder().encode(SECRET);
  const expired = await new SignJWT({ uid: company.id }).setProtectedHeader({ alg: "HS256" }).setIssuedAt(Math.floor(Date.now() / 1000) - 7200).setExpirationTime(Math.floor(Date.now() / 1000) - 3600).sign(secret);
  const exp = await get("/portal", expired);
  check("an expired session is sent to sign in", exp.status >= 300 && exp.status < 400, `status ${exp.status}`);
  const tampered = tc.slice(0, -4) + (tc.endsWith("AAAA") ? "BBBB" : "AAAA");
  const tam = await get("/portal", tampered);
  check("a tampered session is sent to sign in", tam.status >= 300 && tam.status < 400, `status ${tam.status}`);
  const wrongKey = await new SignJWT({ uid: company.id }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("1h").sign(new TextEncoder().encode("some-other-secret-some-other-secret-0000"));
  const wk = await get("/portal", wrongKey);
  check("a session signed with another key is refused", wk.status >= 300 && wk.status < 400, `status ${wk.status}`);

  // a suspended organisation loses access at once, and gets it back when reactivated
  await prisma.organisation.update({ where: { id: company.organisationId }, data: { status: "SUSPENDED" } });
  const susp = await get("/portal", tc);
  await prisma.organisation.update({ where: { id: company.organisationId }, data: { status: "APPROVED" } });
  const back = await get("/portal", tc);
  check("a suspended organisation is locked out, then restored", susp.status >= 300 && susp.status < 400 && back.status === 200, `suspended ${susp.status}, restored ${back.status}`);

  // a deactivated login is locked out
  await prisma.user.update({ where: { id: company.id }, data: { active: false } });
  const inactive = await get("/portal", tc);
  await prisma.user.update({ where: { id: company.id }, data: { active: true } });
  check("a deactivated login is locked out", inactive.status >= 300 && inactive.status < 400, `status ${inactive.status}`);

  // half an hour without activity signs the session out; recent activity keeps it open
  const old = await token(company.id, 40 * 60);
  const idle = await fetch(BASE + "/portal", { redirect: "manual", headers: { cookie: `wajibu_session=${old}` } });
  check("a session unused for 30 minutes is signed out", redirected(idle) && (idle.headers.get("location") ?? "").includes("error=idle"), `status ${idle.status}`);
  const iat = JSON.parse(Buffer.from(old.split(".")[1], "base64url").toString()).iat;
  const seen = await new SignJWT({ seen: company.id, sid: iat, at: Math.floor(Date.now() / 1000) - 5 * 60 }).setProtectedHeader({ alg: "HS256" }).sign(secret);
  const inUse = await fetch(BASE + "/portal", { redirect: "manual", headers: { cookie: `wajibu_session=${old}; wajibu_seen=${seen}` } });
  check("a session used 5 minutes ago stays signed in", inUse.status === 200, `status ${inUse.status}`);
  check("using the portal restarts the 30 minutes", inUse.headers.getSetCookie().some((c) => c.startsWith("wajibu_seen=")));
}

const mailedCodes = () => [...serverLog.matchAll(/Your code: (\d{6})/g)].map((m) => m[1]);
/** Waits for a new sign-in code to appear in the server's output after `seen` earlier ones. */
async function nextCode(seen) {
  for (let i = 0; i < 40; i++) {
    const all = mailedCodes();
    if (all.length > seen) return all[all.length - 1];
    await new Promise((r) => setTimeout(r, 250));
  }
  return "";
}
const jarOf = (cookies, prev = "") => {
  const map = new Map(prev.split("; ").filter(Boolean).map((c) => [c.split("=")[0], c]));
  for (const c of cookies) {
    const pair = c.split(";")[0];
    if (/;\s*Max-Age=0/i.test(c) || pair.endsWith("=")) map.delete(pair.split("=")[0]);
    else map.set(pair.split("=")[0], pair);
  }
  return [...map.values()].join("; ");
};

/** Runs last: turning two-step sign-in on signs the admin out of every older session. */
async function twoStepTests({ admin }) {
  console.log("\nTwo-step sign-in (emailed code)");
  const password = "Smoke-" + Math.random().toString(36).slice(2) + "-A9";
  await prisma.user.update({ where: { id: admin.id }, data: { passwordHash: await bcrypt.hash(password, 10), mustChangePassword: false } });
  const ta = await token(admin.id);
  const has = (name) => (f) => f.html.includes(`name="${name}"`);

  const post = async (path, cookieHeader, pick, extra) => {
    const page = await fetch(BASE + path, { headers: { cookie: cookieHeader } });
    const form = parseForms(await page.text()).find(pick);
    if (!form) return { status: page.status, location: "", cookies: [] };
    const fd = new FormData();
    for (const [k, v] of form.fields) fd.append(k, v);
    for (const [k, v] of Object.entries(extra)) { fd.delete(k); fd.append(k, v); }
    const res = await fetch(BASE + path, { method: "POST", body: fd, redirect: "manual", headers: { cookie: cookieHeader } });
    return { status: res.status, location: res.headers.get("location") ?? "", cookies: res.headers.getSetCookie() };
  };

  // turning it on: password first, then the code that was emailed
  let seen = mailedCodes().length;
  const start = await post("/admin/security", `wajibu_session=${ta}`, has("password"), { password });
  const setupCode = await nextCode(seen);
  check("turning it on emails a code", /^\d{6}$/.test(setupCode) && start.location.includes("step=confirm"), start.location);
  let jar = jarOf(start.cookies, `wajibu_session=${ta}`);
  const badOn = await post("/admin/security?step=confirm", jar, has("code"), { code: setupCode === "000000" ? "111111" : "000000" });
  check("a wrong code does not turn it on", badOn.location.includes("error=code"), badOn.location);
  const on = await post("/admin/security?step=confirm", jar, has("code"), { code: setupCode });
  const stored = await prisma.user.findUnique({ where: { id: admin.id } });
  check("the right code turns it on", !!stored.totpEnabledAt, on.location);

  // signing in: password, then a new emailed code
  seen = mailedCodes().length;
  const signIn = await post("/login", "", has("email"), { email: admin.email, password });
  const signInCode = await nextCode(seen);
  jar = jarOf(signIn.cookies);
  check("the password alone does not sign in", signIn.location.includes("/login/verify") && !signIn.cookies.some((c) => c.startsWith("wajibu_session=")), signIn.location);
  check("signing in emails a code", /^\d{6}$/.test(signInCode));
  const ticket = signIn.cookies.find((c) => c.startsWith("wajibu_2fa="))?.split(";")[0] ?? "";
  const asSession = await get("/admin", ticket.split("=")[1]);
  check("the half-way ticket opens nothing", redirected(asSession), `status ${asSession.status}`);

  const page = await fetch(BASE + "/login/verify", { headers: { cookie: jar } });
  const shown = await page.text();
  check("the page names where the code went, masked", shown.includes("@") && !shown.includes(admin.email), "");

  const wrong = await post("/login/verify", jar, has("code"), { code: signInCode === "000000" ? "111111" : "000000" });
  check("a wrong code is refused", wrong.location.includes("error=wrong"), wrong.location);

  seen = mailedCodes().length;
  const resend = await post("/login/verify", jar, (f) => f.html.includes("Send a new code"), {});
  const freshCode = await nextCode(seen);
  jar = jarOf(resend.cookies, jar);
  check("a new code can be sent", /^\d{6}$/.test(freshCode) && resend.location.includes("sent=1"), resend.location);
  const oldCode = await post("/login/verify", jar, has("code"), { code: signInCode });
  check("the earlier code stops working", oldCode.location.includes("error=wrong"), oldCode.location);

  const right = await post("/login/verify", jar, has("code"), { code: freshCode });
  check("the right code signs in", right.cookies.some((c) => c.startsWith("wajibu_session=")), right.location);
  const again = await post("/login/verify", ticket, has("code"), { code: freshCode });
  check("a used code is refused", /error=(expired|wrong)/.test(again.location), again.location);

  let last;
  for (let i = 0; i < 6; i++) last = await post("/login/verify", jar, has("code"), { code: "000000" });
  check("repeated wrong codes are locked out", last.location.includes("error=locked"), last.location);

  // five wrong passwords lock the address, even for the right password
  await prisma.auditLog.deleteMany({ where: { action: { in: ["login.failed", "login.failed.ip"] } } });
  const tries = [];
  for (let i = 0; i < 5; i++) tries.push(await post("/login", "", has("email"), { email: admin.email, password: "Not-the-password-1" }));
  check("the first five wrong passwords are simply refused", tries.every((t) => t.location.includes("error=invalid")), tries.map((t) => t.location).join(" "));
  const sixth = await post("/login", "", has("email"), { email: admin.email, password });
  check("after five wrong passwords the account is locked", sixth.location.includes("error=locked"), sixth.location);
  await prisma.auditLog.deleteMany({ where: { action: { in: ["login.failed", "login.failed.ip"] } } });
}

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
  if (LOAD) await seedLoad(company);
  console.log("Starting the site on port " + PORT + "...");
  server = spawn("npx next dev -p " + PORT, { shell: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, SESSION_SECRET: SECRET, SIGNIN_CODE: "off" } });
  // Without an email key the server prints each message, which is how the test reads the sign-in codes.
  for (const stream of [server.stdout, server.stderr]) stream.on("data", (d) => { serverLog += d.toString(); });
  if (!(await waitForServer())) throw new Error("the site did not start in time");

  console.log("\nPublic pages");
  await expectPage("home page", "/", null, 200, "Your ESG. Evidenced.");
  for (const [p, t] of [["/about", "Why we exist"], ["/services", "Compare engagements"], ["/impact", "Real engagements"], ["/insights", "Six topics"], ["/contact", "Send enquiry"], ["/privacy", "Privacy Policy"], ["/terms", "Terms and Conditions"], ["/thank-you?for=newsletter", "on the list"], ["/credits", "Wikimedia Commons"]])
    await expectPage(`website ${p}`, p, null, 200, t);
  // Every link on the public website must lead to a page, and to a section that exists on it.
  const pages = new Map();
  const load = async (path) => pages.get(path) ?? pages.set(path, await get(path)).get(path);
  const queue = ["/"], broken = [], visited = new Set();
  while (queue.length) {
    const from = queue.shift();
    if (visited.has(from)) continue;
    visited.add(from);
    for (const m of (await load(from)).text.matchAll(/<a\b[^>]*?href="(\/[^"]*)"/g)) {
      const [target, hash] = m[1].split("#");
      const path = target.split("?")[0];
      const page = await load(path);
      if (page.status >= 400) broken.push(`${from} -> ${m[1]} (${page.status})`);
      else if (hash && !page.text.includes(`id="${hash}"`)) broken.push(`${from} -> ${m[1]} (no such section)`);
      else if (page.status === 200 && !["/login", "/request-access", "/forgot-password", "/help", "/data-and-privacy"].includes(path)) queue.push(path);
    }
  }
  check(`website links all work (${visited.size} pages)`, broken.length === 0, [...new Set(broken)].join("; "));
  // What search engines see: every address in the sitemap loads, may be indexed and describes itself.
  const listed = [...(await get("/sitemap.xml")).text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const titles = new Set(), problems = [];
  for (const path of listed) {
    const { status, text } = await get(path);
    const title = text.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
    if (status !== 200) problems.push(`${path} status ${status}`);
    if (!title || titles.has(title)) problems.push(`${path} title missing or repeated`);
    titles.add(title);
    if (/<meta name="robots" content="[^"]*noindex/.test(text)) problems.push(`${path} is noindex`);
    for (const need of ['name="description"', 'rel="canonical"', 'property="og:image"', "application/ld+json"]) if (!text.includes(need)) problems.push(`${path} lacks ${need}`);
    for (const m of text.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      try { JSON.parse(m[1]); } catch { problems.push(`${path} has broken structured data`); }
    }
  }
  check(`search engines can read all ${listed.length} sitemap pages`, listed.length > 10 && problems.length === 0, problems.join("; "));
  const robots = (await get("/robots.txt")).text;
  check("robots points to the sitemap and keeps the portal out", robots.includes("/sitemap.xml") && robots.includes("Disallow: /portal"));
  await expectPage("an article", "/insights/modern-slavery-statement", null, 200, "section 54");
  await expectPage("unknown address", "/no-such-page", null, 404, "Page not found");
  await expectPage("sign-in page", "/login", null, 200, "Sign in");
  await expectPage("help page", "/help", null, 200);
  await expectPage("data and privacy page", "/data-and-privacy", null, 200, "Data and privacy");
  await expectPage("request access page", "/request-access", null, 200, "Request access");
  const h = await expectPage("health check", "/api/health", null, 200);
  if (h) check("security headers present", !!h.headers.get("x-content-type-options") && !!h.headers.get("cross-origin-opener-policy"));
  await expectPage("digest endpoint refuses without secret", "/api/cron/digest", null, 401);

  console.log("\nNewsletter");
  const reader = `smoke-${Date.now()}@reader.test`;
  const signUp = (email) => fetch(BASE + "/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, page: "/insights" }) });
  check("a sign-up is saved", (await signUp(reader)).status === 200);
  check("signing up twice is fine", (await signUp(reader.toUpperCase())).status === 200);
  check("a bad address is refused", (await signUp("not-an-address")).status === 400);
  const anon = await get("/api/portal/subscribers");
  check("the subscriber list needs sign-in", [302, 307, 401, 403].includes(anon.status), `status ${anon.status}`);
  const list = await get("/api/portal/subscribers", ta);
  check("admin downloads subscribers once each", list.text.toLowerCase().split(reader).length === 2);
  await expectPage("admin subscribers page", "/admin/subscribers", ta, 200, reader);
  const blocked = await get("/api/portal/subscribers", tc);
  check("a company cannot download subscribers", blocked.status === 403, `status ${blocked.status}`);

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
  if (LOAD) await timePages(ta, tc);
  await formTests({ ta, tc, company, charity });
  await moreFormTests({ ta, company, charity });
  await edgeTests({ ta, tc, company });
  const cmd = await get("/api/portal/my-data", th);
  check("charity my-data is JSON", cmd.status === 200 && cmd.text.trim().startsWith("{"), `status ${cmd.status}`);
  const noShort = await get("/api/portal/shortlist", th);
  check("charity cannot download a shortlist", noShort.status === 403, `status ${noShort.status}`);
  await twoStepTests({ admin });
}

try {
  await main();
} catch (e) {
  check("setup", false, String(e?.message ?? e));
} finally {
  stopServer();
  try { await prisma?.$disconnect(); } catch {}
  try { await prisma?.notification.deleteMany({ where: { title: { startsWith: "[smoke]" } } }); } catch {}
  try { await prisma?.subscriber.deleteMany({ where: { email: { endsWith: "@reader.test" } } }); } catch {}
  try { await prisma?.$disconnect(); } catch {}
  console.log("\nRemoving demo data...");
  run("npm run db:demo:clean --silent");
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
process.exit(failed.length ? 1 : 0);
