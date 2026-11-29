/**
 * Weekly digest emails. Each builder returns null when there is nothing to say, so nobody gets an empty
 * "nothing happened" email. Plain text only, no tracking, and every message says how to stop receiving it.
 */
export type Digest = { subject: string; text: string };

const footer = (origin: string) =>
  `\n\nOpen the portal: ${origin}/login\nYou get this short summary once a week, only when there is something to report. ` +
  `To stop it, turn it off on the Account page (${origin}/portal/account).\n\nWAJIBU Charity Portal`;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function companyDigest(name: string, origin: string, d: { newCharities: number; fits: { name: string; because: string[] }[] }): Digest | null {
  if (d.newCharities <= 0) return null;
  const lines = [`Hello ${name},`, "", `${plural(d.newCharities, "new charity has", "new charities have")} joined the directory this week.`];
  if (d.fits.length) {
    lines.push("", "These look like a fit for the priorities in your profile:");
    for (const f of d.fits) lines.push(`  - ${f.name} (${f.because.join(", ")})`);
  }
  lines.push("", `Browse them: ${origin}/portal/directory`);
  return { subject: "New charities in the WAJIBU directory", text: lines.join("\n") + footer(origin) };
}

export function charityDigest(name: string, origin: string, d: { viewers: number; shortlists: number }): Digest | null {
  if (d.viewers <= 0 && d.shortlists <= 0) return null;
  const parts = [];
  if (d.viewers > 0) parts.push(`${plural(d.viewers, "company viewed", "companies viewed")} your profile`);
  if (d.shortlists > 0) parts.push(`${plural(d.shortlists, "company shortlisted", "companies shortlisted")} it`);
  return {
    subject: "Companies are looking at your WAJIBU profile",
    text: `Hello ${name},\n\nThis week ${parts.join(" and ")}. Company names stay private; WAJIBU will introduce you when a company asks to connect.` + footer(origin),
  };
}

export function adminDigest(
  name: string,
  origin: string,
  a: { staleConns: number; readyDrafts: number; neverSignedIn: number; pendingRequests: number }
): Digest | null {
  const items: string[] = [];
  if (a.pendingRequests > 0) items.push(`${plural(a.pendingRequests, "access request is", "access requests are")} waiting for a decision`);
  if (a.staleConns > 0) items.push(`${plural(a.staleConns, "connection request has", "connection requests have")} waited more than 5 days`);
  if (a.readyDrafts > 0) items.push(`${plural(a.readyDrafts, "draft charity is", "draft charities are")} complete and ready to publish`);
  if (a.neverSignedIn > 0) items.push(`${plural(a.neverSignedIn, "organisation has", "organisations have")} never signed in`);
  if (!items.length) return null;
  return {
    subject: "WAJIBU portal: items need attention",
    text: `Hello ${name},\n\n${items.map((i) => `  - ${i}`).join("\n")}\n\nOpen the admin area: ${origin}/admin` + footer(origin),
  };
}
