import Link from "next/link";

export const metadata = { title: "Data and privacy" };

/**
 * Plain-English description of how the portal handles data. It describes what the software actually does today.
 * The wording should be checked by whoever handles WAJIBU's legal and data-protection responsibilities before launch.
 */
export default function DataAndPrivacyPage() {
  const h = { fontSize: 26, margin: "34px 0 10px" } as const;
  const li = { marginBottom: 6 } as const;
  return (
    <main className="pt-main narrow" id="main">
      <p className="pt-eyebrow">Charity Portal</p>
      <h1 className="pt-title">Data and privacy</h1>
      <p className="pt-sub">
        How the WAJIBU Charity Portal looks after the information you give us, in plain English. For the website&rsquo;s own privacy notice see the{" "}
        <Link href="/privacy" style={{ textDecoration: "underline" }}>main privacy page</Link>.
      </p>

      <h2 style={h}>What we keep</h2>
      <ul style={{ lineHeight: 1.7, paddingLeft: 20 }}>
        <li style={li}><strong>Your organisation:</strong> name, country, and the profile WAJIBU holds for it (for a charity: registered number, summary, sectors, compliance level and photos; for a company: industry and the priorities you write).</li>
        <li style={li}><strong>Your login:</strong> the administrator&rsquo;s name and email address, a scrambled (hashed) password &ndash; we cannot read it &ndash; and when you last signed in. WAJIBU staff who turn on two-step sign-in also have an encrypted sign-in key on file.</li>
        <li style={li}><strong>What you do in the portal:</strong> shortlists and your private notes on them, connection requests and their history, change requests and notifications, plus a security record of sign-ins and account changes.</li>
        <li style={li}><strong>Your first request:</strong> what you typed into the Request access form.</li>
      </ul>

      <h2 style={h}>Who can see it</h2>
      <ul style={{ lineHeight: 1.7, paddingLeft: 20 }}>
        <li style={li}><strong>WAJIBU staff</strong> can see everything, because they run the portal and make every introduction.</li>
        <li style={li}><strong>A charity&rsquo;s profile</strong> is visible to approved companies that are signed in, once WAJIBU publishes it. It is not public on the internet.</li>
        <li style={li}><strong>Companies are private.</strong> Other companies never see them. Charities see only counts (for example &ldquo;3 companies viewed your profile&rdquo;), never names, until WAJIBU introduces the two sides.</li>
        <li style={li}><strong>A company&rsquo;s priorities text</strong> is visible only to that company and WAJIBU.</li>
      </ul>

      <h2 style={h}>Cookies</h2>
      <p style={{ lineHeight: 1.7 }}>
        The portal uses one essential cookie to keep you signed in. It lasts at most 8 hours, is not used for tracking or advertising, and is removed when you sign out. You can end every
        session on every device from the Account page.
      </p>

      <h2 style={h}>Emails</h2>
      <p style={{ lineHeight: 1.7 }}>
        We email you about things that matter for your account: password resets, connection updates and, if switched on, a short weekly summary that is only sent when there is something to report. To stop the weekly
        summary, turn it off on the Account page.
      </p>

      <h2 style={h}>Your choices</h2>
      <ul style={{ lineHeight: 1.7, paddingLeft: 20 }}>
        <li style={li}><strong>See your data:</strong> sign in and choose <em>Download my data</em> on the Account page for a copy of what we hold about your organisation and login.</li>
        <li style={li}><strong>Correct it:</strong> companies can edit their priorities on the Account page; charities can send WAJIBU a change request from their dashboard.</li>
        <li style={li}><strong>Delete it:</strong> choose <em>Request account deletion</em> on the Account page. WAJIBU reviews the request and, when it is carried out, removes the organisation, its login, profile, photos, shortlists and connection history.</li>
      </ul>

      <h2 style={h}>Keeping it safe</h2>
      <p style={{ lineHeight: 1.7 }}>
        Access is by invitation only, one administrator per organisation. Sign-in is protected against repeated guessing, sessions end automatically, and the connection to the portal is encrypted. WAJIBU keeps its own
        backup copy of the portal&rsquo;s data.
      </p>

      <p className="pt-hint" style={{ marginTop: 32 }}>
        Questions about your data? Email <a href="mailto:Admin1@wajibu.uk" style={{ textDecoration: "underline" }}>Admin1@wajibu.uk</a>.
      </p>
    </main>
  );
}
