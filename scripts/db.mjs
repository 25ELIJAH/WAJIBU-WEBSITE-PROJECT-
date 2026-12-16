// Chooses the right Prisma schema from DATABASE_URL, so the same code runs on SQLite (local) and
// PostgreSQL (production) with no manual edits.
//
//   node scripts/db.mjs generate   – prisma generate
//   node scripts/db.mjs deploy     – prisma migrate deploy (production)
//   node scripts/db.mjs build      – generate, migrate (if Postgres), then next build
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// Load .env for local runs (hosts inject real environment variables instead).
const envFile = path.join(process.cwd(), ".env");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"#\r\n]*)"?\s*$/i);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}

const url = process.env.DATABASE_URL ?? "";
const postgres = /^postgres(ql)?:\/\//i.test(url);
const schemaArg = postgres ? " --schema prisma/postgres/schema.prisma" : "";
const run = (cmd, env = process.env) => execSync(cmd, { stdio: "inherit", env });

/**
 * Migrations need a DIRECT database connection: a pooled one (Neon's "-pooler" host, PgBouncer) can time out
 * while Prisma takes its migration lock (error P1002). Use DIRECT_URL if it is set, otherwise derive the direct
 * Neon host by dropping "-pooler". The running site keeps using the pooled DATABASE_URL.
 */
const directUrl = process.env.DIRECT_URL || url.replace(/-pooler(\.[^/]*neon\.tech)/i, "$1");

/** Neon databases sleep when idle; the first connection can time out, so retry a few times before failing. */
function migrate() {
  const env = { ...process.env, DATABASE_URL: directUrl };
  // Most builds have no new migration. Checking status does not take the migration lock, so an ordinary
  // deploy cannot be blocked by a stuck lock; the lock is only needed when there is something to apply.
  try {
    execSync(`npx prisma migrate status${schemaArg}`, { stdio: "ignore", env });
    console.log("Database is up to date - no migrations to apply.");
    return;
  } catch {
    console.log("Pending migrations found - applying.");
  }
  for (let attempt = 1; ; attempt++) {
    try {
      run(`npx prisma migrate deploy${schemaArg}`, env);
      return;
    } catch (err) {
      if (attempt >= 4) throw err;
      console.warn(`Migration attempt ${attempt} failed, retrying in 8 seconds (the database may be waking up)...`);
      execSync("node -e \"setTimeout(()=>{},8000)\"");
    }
  }
}

const task = process.argv[2];
if (task === "generate") {
  run(`npx prisma generate${schemaArg}`);
} else if (task === "deploy") {
  if (!postgres) throw new Error("db deploy needs a postgres:// DATABASE_URL. Locally use `npx prisma migrate dev`.");
  migrate();
} else if (task === "build") {
  run(`npx prisma generate${schemaArg}`);
  // On a hosted build with a Postgres database, apply pending migrations automatically.
  if (postgres) migrate();
  if (postgres && process.env.VERCEL_ENV === "production" && process.env.BOOTSTRAP_ADMIN_EMAIL) {
    try {
      run("node scripts/bootstrap-admin.mjs", { ...process.env, DATABASE_URL: directUrl });
    } catch {
      console.warn("Bootstrap admin: could not run. The deploy continues.");
    }
  }
  run("npx next build");
} else {
  throw new Error("Usage: node scripts/db.mjs generate|deploy|build");
}
