import "server-only";

type Mail = { to: string | string[]; subject: string; /** What the Activity log calls this message if it fails, when the subject holds something secret. */ logAs?: string; text: string; html?: string; headers?: Record<string, string> };
type Payload = { from: string; to: string[]; subject: string; text: string; html?: string; headers?: Record<string, string> };
export type SendResult = { ok: boolean; status: number | null };

/** True when outgoing email is configured. Shown to administrators so a missing key is never a surprise. */
export const emailConfigured = () => !!process.env.RESEND_API_KEY;

/**
 * Posts one message to Resend. Gives up after 8 seconds per attempt and tries once more on a network error,
 * a timeout, rate limiting (429) or a server error (5xx). Other 4xx answers (bad key, unverified domain,
 * invalid address) are permanent, so they are not retried.
 */
export async function sendWithRetry(
  key: string,
  payload: Payload,
  fetchImpl: typeof fetch = fetch,
  retryDelayMs = 500
): Promise<SendResult> {
  let last: SendResult = { ok: false, status: null };
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, retryDelayMs));
    try {
      const res = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000),
      });
      last = { ok: res.ok, status: res.status };
      if (res.ok) return last;
      if (res.status !== 429 && res.status < 500) return last; // permanent failure
    } catch {
      last = { ok: false, status: null }; // network error or timeout: retry once
    }
  }
  return last;
}

/**
 * Sends email through Resend (https://resend.com) when RESEND_API_KEY is set.
 * Without a key the message is only logged, so the portal still works in development;
 * in-app notifications are always created regardless. A failed delivery never breaks the action that
 * triggered it, but it is written to the Activity log (subject only, never the message) so WAJIBU can see it.
 */
export async function sendMail({ to, subject, logAs, text, html, headers }: Mail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM ?? "WAJIBU <no-reply@wajibu.uk>";
  if (!key) {
    console.info(`[mail:dev] to=${[to].flat().join(",")} subject="${subject}"`);
    // Local development only: show the body (e.g. a password-reset link). Never logged in production.
    if (process.env.NODE_ENV !== "production") console.info(`[mail:dev] body:
${text}`);
    return false;
  }

  const result = await sendWithRetry(key, { from, to: [to].flat(), subject, text, ...(html ? { html } : {}), ...(headers ? { headers } : {}) });
  if (!result.ok) {
    console.error("[mail] delivery failed", result.status ?? "no response");
    try {
      const { db } = await import("./db");
      await db.auditLog.create({ data: { actorId: null, action: "mail.failed", detail: `"${logAs ?? subject}" (${result.status ?? "no response"})` } });
    } catch {
      /* logging must never break the caller */
    }
  }
  return result.ok;
}
