/**
 * The "is this site set up properly" checklist shown to WAJIBU admins. Pure function over the environment so it can be
 * tested; it only ever reports yes/no and a hint, never the value of a secret.
 */
export type Check = { id: string; label: string; ok: boolean; required: boolean; hint: string };

export function statusChecks(env: Record<string, string | undefined>, dbOk: boolean): Check[] {
  const has = (k: string) => !!env[k]?.trim();
  const isPostgres = /^postgres/i.test(env.DATABASE_URL ?? "");
  return [
    { id: "db", label: "Database responds", ok: dbOk, required: true, hint: "If this fails, the portal cannot work. Check the Neon database and DATABASE_URL in Vercel." },
    { id: "pg", label: "Using the production (PostgreSQL) database", ok: isPostgres, required: false, hint: "On your own computer this is a local SQLite file, which is expected there." },
    { id: "secret", label: "Session secret is set and strong", ok: (env.SESSION_SECRET ?? "").length >= 32, required: true, hint: "SESSION_SECRET must be at least 32 characters, otherwise sign-in is not safe." },
    { id: "site", label: "Public site address is set", ok: has("NEXT_PUBLIC_SITE_URL"), required: true, hint: "NEXT_PUBLIC_SITE_URL (for example https://wajibu.uk) is used in emailed links." },
    { id: "email", label: "Email is configured", ok: has("RESEND_API_KEY"), required: true, hint: "Add RESEND_API_KEY, and verify wajibu.uk in Resend. Without it nobody receives reset links or notices." },
    { id: "from", label: "Email sender address is set", ok: has("MAIL_FROM"), required: false, hint: "MAIL_FROM, for example WAJIBU <no-reply@wajibu.uk>. A default is used when empty." },
    { id: "notify", label: "Admin notification mailbox is set", ok: has("NOTIFY_EMAIL"), required: false, hint: "NOTIFY_EMAIL receives new access requests and change requests. Admin1@wajibu.uk is used when empty." },
    { id: "cron", label: "Weekly digest secret is set", ok: has("CRON_SECRET"), required: false, hint: "CRON_SECRET lets the weekly cron call the digest. Optional." },
    { id: "digest", label: "Weekly digest emails are switched on", ok: env.DIGEST_ENABLED === "1", required: false, hint: "Set DIGEST_ENABLED=1 when you want weekly emails to start." },
  ];
}

/** Overall verdict: every required check passes (optional ones only inform). */
export const allRequiredOk = (checks: Check[]) => checks.filter((c) => c.required).every((c) => c.ok);
