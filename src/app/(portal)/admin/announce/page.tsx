import Link from "next/link";
import { db } from "@/lib/portal/db";
import { requireUser } from "@/lib/portal/session";
import { emailConfigured } from "@/lib/portal/mail";
import { sendAnnouncement } from "../actions";

export const metadata = { title: "Announcement" };
export const dynamic = "force-dynamic";

const AUDIENCES = { charities: "All charities", companies: "All companies", all: "Everyone" } as const;
const ERR: Record<string, string> = {
  invalid: "Please write a subject and a message, and tick the box to confirm.",
  limit: "Three announcements a day is the limit. Try again tomorrow.",
  none: "There is nobody to send to.",
};

export default async function AnnouncePage({ searchParams }: { searchParams: Promise<{ to?: string; sent?: string; error?: string }> }) {
  await requireUser("ADMIN");
  const sp = await searchParams;
  const to = sp.to && Object.hasOwn(AUDIENCES, sp.to) ? (sp.to as keyof typeof AUDIENCES) : "all";
  const count = await db.organisation.count({
    where: { status: "APPROVED", users: { some: { active: true } }, ...(to === "charities" ? { type: "CHARITY" } : to === "companies" ? { type: "COMPANY" } : {}) },
  });

  return (
    <main className="pt-main narrow" id="main">
      <p className="pt-eyebrow">Admin</p>
      <h1 className="pt-title">Announcement</h1>
      <p className="pt-sub">Send one short message to the administrators of many organisations. It appears in their notifications and, when email is set up, in their inbox.</p>
      {sp.sent && <div className="pt-msg ok" role="status">Sent to {Number(sp.sent) || 0} organisation{Number(sp.sent) === 1 ? "" : "s"}.</div>}
      {sp.error && <div className="pt-msg err" role="alert">{ERR[sp.error] ?? "Something went wrong."}</div>}
      {!emailConfigured() && <div className="pt-msg err" role="status">Email is not set up, so this will only create in-app notifications. See <Link href="/admin/status" style={{ textDecoration: "underline" }}>Status</Link>.</div>}

      <div className="pt-subnav">
        {Object.entries(AUDIENCES).map(([k, v]) => (
          <Link key={k} href={`/admin/announce?to=${k}`} className={`pt-chip${to === k ? " on" : ""}`}>{v}</Link>
        ))}
      </div>

      <form action={sendAnnouncement} className="pt-card pt-form">
        <input type="hidden" name="to" value={to} />
        <div className="pt-field">
          <label htmlFor="subject">Subject</label>
          <input id="subject" name="subject" required maxLength={120} />
        </div>
        <div className="pt-field">
          <label htmlFor="message">Message</label>
          <textarea id="message" name="message" required rows={6} maxLength={2000} />
        </div>
        <label className="pt-pick">
          <input type="checkbox" name="confirm" value="yes" required /> Send this to {count} organisation{count === 1 ? "" : "s"} ({AUDIENCES[to].toLowerCase()}). It cannot be recalled.
        </label>
        <button type="submit" className="pt-btn dark" disabled={count === 0}>Send announcement</button>
      </form>
    </main>
  );
}
