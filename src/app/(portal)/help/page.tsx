import Link from "next/link";

export const metadata = { title: "Help" };

const FAQ: { q: string; a: React.ReactNode }[] = [
  {
    q: "How do I get access?",
    a: (
      <>
        Access is by invitation. <Link href="/request-access" style={{ textDecoration: "underline" }}>Request access</Link> and tell us about your
        organisation. WAJIBU reviews every request, and once it is approved we nominate one administrator for your organisation and send them a
        login. Each organisation has a single administrator.
      </>
    ),
  },
  {
    q: "I am a company. How do I find and contact a charity?",
    a: "Open the Charity Directory and filter by sector or country, or search by name. Tick the charities you are interested in and add them to your shortlist. When you are ready, choose “Connect me via WAJIBU” on your dashboard. WAJIBU takes over from there and stays in touch with both sides.",
  },
  {
    q: "Can other companies see what I do?",
    a: "No. The company side of the portal is fully private. Companies cannot see each other, and your shortlist and requests are visible only to you and WAJIBU. Private notes you add to your shortlist are not shown to charities or on any WAJIBU screen.",
  },
  {
    q: "I am a charity. Who can see my profile?",
    a: "Only companies that WAJIBU has approved and that are signed in, plus WAJIBU. The directory shows your name and country; your full profile, including your registered charity number, is on your own page. You can open only your own page. When a company asks to connect, you are told that a company has expressed interest; WAJIBU introduces you and keeps the company’s details until the right moment.",
  },
  {
    q: "Why can’t I edit my profile or add photos?",
    a: "WAJIBU manages every profile and all photos so that the directory stays accurate and consistent. To change anything, email Admin1@wajibu.uk and we will update it. Companies can keep their own industry and priorities up to date from the Account page.",
  },
  {
    q: "What do the “Featured” label and compliance level mean?",
    a: "WAJIBU rates each charity on a compliance scale of 0 to 5 and can feature charities it particularly recommends. The directory lists featured charities first, then by compliance level, then alphabetically.",
  },
  {
    q: "What happens to my data?",
    a: (
      <>
        Read <Link href="/data-and-privacy" style={{ textDecoration: "underline" }}>Data and privacy</Link> for what we keep, who can see it, and how to download or delete it.
      </>
    ),
  },
  {
    q: "I forgot my password.",
    a: (
      <>
        Use <Link href="/forgot-password" style={{ textDecoration: "underline" }}>Forgot your password?</Link> on the sign-in page. We email a one-time link that works
        for one hour and only once. If the email does not arrive, WAJIBU can reset your password for you; contact Admin1@wajibu.uk. A password needs at least
        10 characters with upper-case, lower-case and a number. Changing your password signs you out everywhere else.
      </>
    ),
  },
  {
    q: "How do I close my account?",
    a: "Accounts can only be deleted by WAJIBU. Open your Account page and choose “Request account deletion”. WAJIBU will review the request and contact you.",
  },
];

export default function HelpPage() {
  return (
    <main className="pt-main narrow" id="main">
      <p className="pt-eyebrow">Charity Portal</p>
      <h1 className="pt-title">How the portal works</h1>
      <p className="pt-sub">
        A private directory that connects companies with vetted charities, run end to end by WAJIBU. Quick answers below; for anything else
        email <a href="mailto:Admin1@wajibu.uk" style={{ textDecoration: "underline" }}>Admin1@wajibu.uk</a>.
      </p>

      <div style={{ display: "grid", gap: 12 }}>
        {FAQ.map((f) => (
          <details key={f.q} className="pt-card">
            <summary style={{ cursor: "pointer", fontWeight: 600, color: "var(--gd)" }}>{f.q}</summary>
            <p style={{ margin: "12px 0 0", lineHeight: 1.7 }}>{f.a}</p>
          </details>
        ))}
      </div>

      <p className="pt-hint" style={{ marginTop: 24 }}>
        Ready? <Link href="/login" style={{ textDecoration: "underline" }}>Sign in</Link> or{" "}
        <Link href="/request-access" style={{ textDecoration: "underline" }}>request access</Link>.
      </p>
    </main>
  );
}
