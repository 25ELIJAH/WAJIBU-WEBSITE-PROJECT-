# WAJIBU Charity Portal

A private directory that connects companies with vetted charities. WAJIBU controls every account, every
profile and every introduction. The portal uses the same palette, fonts and buttons as the main site.

## Decisions it implements

| Area | Decision |
| --- | --- |
| Registration | Organisations **request access** (`/request-access`). WAJIBU reviews, approves and chooses the single administrator who receives the login. |
| Visibility | Charity profiles are visible **only to signed-in companies** (and WAJIBU). A charity can open **only its own page**. Companies cannot see each other – the company side is fully private. |
| Passwords | Anyone can use **Forgot your password?** on the sign-in page: a one-time link (valid 1 hour, works once, max 3 per hour) is emailed. Using it signs the account out everywhere else. WAJIBU can also reset any password from Admin. |
| Accounts | **One administrator per organisation**, set by WAJIBU. WAJIBU's own administrator is `Admin1@wajibu.uk` (Samuel Orie). |
| Deletion | Charities and companies cannot delete anything. They press **Request account deletion** on their Account page; WAJIBU sees it under Admin → Requests and either deletes the organisation (Organisations → Manage → Delete) or declines it. |
| Uploads | **No upload capability for charities or companies.** Only WAJIBU administrators add photos (JPG/PNG/WebP, 5 MB, verified from the file bytes, stored in the database and served only to permitted users). No videos. |
| Sectors | Environment, Social Welfare, Education and Orphanage to start. WAJIBU manages the list in **Admin → Sectors** – add, rename, hide, or remove a sector (only when no charity uses it); existing tags keep working. |
| Profile | Directory cards show **name and country only**. The profile page shows the registered charity number in the summary. |
| Search | Companies filter by **sector** and can search by name or country; results are paged (24 per page). Company administrators keep their own **industry** and **values & priorities** on their Account page (text only, private); this feeds the future AI matching. |
| Suggestions | A company's dashboard shows **Suggested for you**: charities whose summary and sectors fit the priorities it wrote on its Account page (broad themes such as environment, education, children, health, water, poverty & welfare, plus shared words). Explainable keyword matching in `src/lib/portal/matching.ts` – the stand-in for the future AI matching. |
| Shortlist | Companies tick several charities, add them to their **dashboard** shortlist, then request a connection for the selection. With two or more shortlisted, **Compare side by side** shows country, sectors, compliance and summary in one table; ticking charities in the directory and choosing **Compare selected** does the same without shortlisting. | 
| Matching | The company selects the charity, **WAJIBU takes over**. Both parties are notified (in-app, plus email when configured). The charity is told "a company has expressed interest" – the company's identity stays with WAJIBU. |
| Featuring | WAJIBU can **feature** a charity and set a **compliance level (0–5)**. Order: featured → compliance level → A–Z. |
| Reporting | Admin → Reports: views, distinct companies, shortlist adds and connection requests per charity (7/30/90 days or all time), with a **Download CSV** button (spreadsheet-safe). Admin → **Activity** is an audit log of sign-ins, password changes, approvals, deletions and exports. |
| Change requests | A charity (or company) can send WAJIBU a **Request a change** message from its dashboard. Every admin is notified (and the admin mailbox emailed), with a link to the organisation. Limited to 5 a day per organisation. |
| Bulk actions | Admin → Organisations: tick rows (or **Select all**), then publish, unpublish, suspend or reactivate in one go. Publishing skips charities whose profile is not complete. Filters are kept. |
| Import checks | Admin → Import has **Check file (changes nothing)**: it reports duplicates (same name or charity number, even spelled differently or repeated in the file), rows with problems, thin profiles and unrecognised sectors, and tidies countries (UK, USA, GHANA). A messy sample lives in `tests/fixtures/messy-charities.csv`. |
| Change history | Each organisation page lists who changed it and when (from the audit log; it does not store old and new values). Companies see **Pick up where you left off** for charities they viewed but did not shortlist. |
| System status | Admin → Status lists what is set up (database, session secret, site address, email, digest) as yes/no, with a **Send test email** button. Admin → Reports has **Download full backup** (ZIP of CSVs, no passwords or photos). |
| Your data | Organisations can **Download my data** (JSON) from the Account page; the public page `/data-and-privacy` explains what is kept and who sees it. Its wording should be reviewed before launch. |
| Profile quality | Organisations list can sort charities by a 0–100 quality score (summary length, number, sector, 3+ photos, compliance, administrator), weakest first. Staff only. |
| Security | Sign-in is limited per email (8 in 15 min) and per network address (25 in 15 min). **Sign out on all devices** is on the Account page. |
| Admin alerts | The **Requests** and **Connections** items in the admin navigation show a number while access requests, deletion requests or new connection requests are waiting. |
| Branding | Portal pages reuse the WAJIBU site design and sit under the WAJIBU brand. |

## Running it

```bash
npm install
cp .env.example .env           # then fill in SESSION_SECRET and ADMIN_PASSWORD
npx prisma migrate dev         # creates the database
npm run db:seed                # creates Admin1@wajibu.uk (must change password at first sign-in)
npm run dev                    # http://localhost:3000/login
```

Generate a session secret with:
`node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`

## Going live (end of November)

The code already runs on SQLite locally and PostgreSQL in production – the right database is chosen from
`DATABASE_URL`, so there is nothing to edit. A ready-made Postgres schema and migration are committed in
`prisma/postgres/` (after any change to `prisma/schema.prisma`, run `npm run db:postgres -- short_name`, which adds a new migration and leaves the earlier ones alone).
Photos are stored in the database, so no separate file storage is needed.

1. **Create a Postgres database** – Neon or Supabase (both have a free tier). Copy the connection string
   (it starts with `postgresql://`).
2. **Create the project on Vercel or Netlify** from this GitHub repo and set these environment variables:
   - `DATABASE_URL` – the Postgres connection string
   - `SESSION_SECRET` – a long random value: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`
   - `NEXT_PUBLIC_SITE_URL` – `https://www.wajibu.uk`
   - optional: `RESEND_API_KEY`, `MAIL_FROM`, `NOTIFY_EMAIL` (email notifications)
   - optional weekly digest emails: `CRON_SECRET` (any long random string; Vercel sends it to the cron) and `DIGEST_ENABLED=1`. Off until both are set and email works. Runs Mondays 08:00 UTC (see vercel.json); nobody is emailed twice in 6 days or when there is nothing to report.
3. **Deploy.** `npm run build` generates the Postgres client and applies the migration automatically before building.
4. **Create the first administrator once**, from your computer, pointing at the production database:
   `DATABASE_URL="postgresql://…" ADMIN_PASSWORD="a-strong-temporary-password" npm run db:seed`
   Then sign in as `Admin1@wajibu.uk` – you will be asked to choose your own password straight away.
5. **Point wajibu.uk at the new deployment** (domain settings on the host).
6. **Email** – create a Resend account, verify `wajibu.uk`, set `RESEND_API_KEY` (and `MAIL_FROM`). **Self-service password
   reset depends on this** – without it no reset email is delivered (WAJIBU can still reset passwords from Admin), and
   notifications appear in the portal only. `NEXT_PUBLIC_SITE_URL` must be the real address: it is used in emailed links
   (the request's Host header is deliberately never trusted in production).
   Sending retries once on a network error, timeout or server error; a permanent failure (wrong key, unverified domain) is
   not retried and shows up under Admin → Activity → **Email problems**. The Admin overview shows a notice while email is not set up.
7. **Soft launch** – use Admin → **Import** to load the first charities from a CSV (e.g. a SharePoint export), then open each
   one to review the profile, add photos, assign its administrator and tick **Published**. Unpublished charities are
   invisible to companies. Admin → **Staff** manages WAJIBU administrator accounts.

## Demo data and monitoring

- **Demo data** – `npm run db:demo` fills a local database with six clearly-labelled "(Demo)" charities, two companies, a demo staff login (admin@demo.wajibu.test) and a little
  activity, and prints their sign-in details once, so you can show stakeholders a populated portal. Remove it all with
  `npm run db:demo:clean`. It refuses to run against a PostgreSQL / production database unless `ALLOW_DEMO=1` is set.
- **Uptime check** – `GET /api/health` returns `{"status":"ok"}` (or 503 if the database is unreachable) and reveals nothing else.
  Point a monitor such as UptimeRobot at it.
- **Errors** – unexpected errors and missing pages inside the portal show a friendly message with a way back; details stay in the server logs.

## Tests

`npm test` runs the unit tests for the CSV importer and exporter (including spreadsheet-formula protection), password rules, reset tokens, sector keys and photo validation.

## Security notes

- Passwords are hashed with bcrypt (cost 12); minimum 12 characters, checked against known data leaks; 5 wrong passwords lock the address for 15 minutes; sessions end after 30 minutes without activity; temporary passwords force a change at first sign-in.
- Sessions are signed (HS256) httpOnly cookies, 8 hours, re-checked against the database on every request, so suspending
  an account takes effect immediately. `/portal`, `/admin` and `/api/portal` redirect to sign-in without a cookie.
- Every admin action re-checks the ADMIN role on the server; companies can act only on their own shortlist and requests.
- Login attempts are rate-limited per email (in memory – put Redis/Upstash behind it when running several instances).
- Temporary passwords are shown to the WAJIBU admin once, via a 30-second httpOnly cookie – never in a URL or email.
- Pages are `noindex` and `no-store`.

## Password reset details

- Tokens are 256-bit random values; only a SHA-256 hash is stored, so a database leak cannot be turned into working links.
- The "forgot password" page answers identically whether or not the address has an account (no account discovery).
- A used link, an expired link, or any other outstanding link for the same account stops working once the password changes.
- Changing or resetting a password invalidates every older session for that user (`User.sessionsValidFrom`).
- The reset page sends `Referrer-Policy: no-referrer` so the token never leaks to third parties.

## Not built yet (by design)

- AI matching on company values (field and extension point exist: `CompanyProfile.values`, `src/app/api/chat/route.ts`).
- Direct SharePoint connection (today: export to CSV and use Admin → Import).

## Smoke test, shortlist export, admin search

- `npm run smoke` starts the site on port 3100 against the local SQLite database, loads the demo data, signs in as a demo admin, company and charity, checks about 35 pages and permission rules, then stops the server and removes the demo data. It refuses to run if `DATABASE_URL` is Postgres.
- People who use Request access now get an acknowledgement email (needs the same Resend settings as other email; silent when email is off).
- A company can download its shortlist as CSV (`/api/portal/shortlist`) and print the dashboard or the compare page (navigation and buttons are hidden when printing).
- Admin → Search (`/admin/search?q=`) finds organisations, logins, connection requests and access requests in one place.

## Preview, CI, email preference, merge

- Admin → an organisation → **Preview as a company** shows a charity profile as companies see it, with a note on whether it is published or what is missing. It records no profile view.
- `.github/workflows/ci.yml` runs typecheck, unit tests and `npm run smoke` on every push and pull request.
- Each login can turn its **weekly summary** off or on from the Account page. The choice is stored as `pref.digest_off` / `pref.digest_on` entries in the activity log (latest wins), so no schema change was needed; the digest cron skips anyone opted out.
- **Merge a duplicate** (organisation page → "Merge a duplicate into this charity"): moves photos, shortlists (de-duplicated), connection requests and profile views to the kept charity, fills its empty fields, combines sectors, keeps the higher compliance level, moves the duplicate's login across if the kept charity has none, then deletes the duplicate. Needs the duplicate's name typed to confirm; recorded as `org.merge`.

## Copies, announcements, accessibility lint

- **Download a copy of an organisation** (`/api/portal/org-copy/<id>`, admin only; linked from the organisation's delete section and the merge confirmation): JSON with the profile, logins (no password hashes), shortlists, connection requests and photo captions. Logged as `org.copy`. Copies are downloaded, not stored, because the activity log is indexed and cannot hold large entries on Postgres.
- **Admin → Announce**: one message to the administrators of all charities, all companies or everyone (up to 300 organisations, three announcements a day, confirmation tick required). Creates in-app notifications and email when email is set up. Logged as `announce.sent` and shown in the overview feed.
- `npm run smoke` now also lints every portal page it loads for: one `<h1>`, `<main id="main">`, `lang`, image alt text, labelled form controls, named buttons and links, and table headers.

## Form tests and keyboard use

- `npm run smoke` now also submits real forms as signed-in demo users (the way a browser without JavaScript does) and checks the database afterwards: company adds a charity to the shortlist and requests a connection; admin announcements (including the 3-a-day limit and the confirmation tick); merge refusing a wrong name and then removing the duplicate. Announcement notifications created by the test are deleted afterwards.
- Keyboard check (done by hand in the browser): the skip link is the first Tab stop and lands in the page content, every control has a visible gold focus outline, and sign-in works from the keyboard alone. Text-field focus outlines were strengthened to the darker gold for contrast.

## More form tests, load check, focus contrast

- `npm run smoke` also covers: a charity's change request, bulk suspend/activate (and nothing ticked), import check (saves nothing) then import, and sign out everywhere. A session created in the same second as a sign-out-everywhere cut-off is kept on purpose (so the new session after a password change works); the test uses a session issued earlier.
- `npm run smoke:load` adds 300 charities, 60 companies, 800 connection requests, 3000 profile views and 3000 activity entries (all named "(Demo)", removed afterwards) and times the heavy pages on a second request; any page over 3 s fails. It found that Admin → Connections took over 4 s, so it now shows the newest 50 (with "Show 50 more", up to 200) and works out each company's "also fits" suggestions once. The organisations list shows at most 200 rows with a note to narrow by search. These timings are from the development server; production is faster.
- Focus outlines on light backgrounds now use the darker gold for contrast (the light gold stays on dark bars).

## Live check, edge cases, keyboard walkthrough

- `npm run smoke:live` (optionally `-- https://wajibu.uk`) is a read-only check of a deployed site: public pages load, security headers, protected pages and downloads turn visitors away, the digest endpoint refuses without its secret, an unknown page is a clean 404, and the sign-in page does not echo markup from the URL. It changes nothing and signs in as nobody.
- `npm run smoke` now has an "Edge cases" section: unknown or malformed ids give 404s, odd query strings do not break pages, expired / tampered / wrongly-signed sessions are refused, and a suspended organisation or deactivated login is locked out and restored.
- Keyboard walkthrough (by hand in the browser): sign-in, then in the directory ticking two charities with Space and opening Compare with Enter all work from the keyboard alone, with a visible focus ring.

## Look and feel (UI revamp)

The portal keeps the site's palette (deep green, gold, cream) and fonts (Libre Caslon Display headings, Libre Franklin text) but is styled in a quieter, more editorial way, all in `src/app/(portal)/portal.css`:

- Square-cornered panels with hairline borders instead of soft rounded boxes, flat gold/green buttons (no gradients, glow or lift-on-hover), squared status pills.
- A slim header with underlined current link (scrolls sideways on phones instead of stacking), page titles followed by a rule, and a ruled "number strip" (`.pt-strip`) on the company dashboard instead of separate stat cards.
- Sign-in has a green panel beside the form (`.pt-auth`).
- Definition lists, tables and notification lists use rules and spacing instead of boxes.
Class names did not change, so every page picks the new look up.

### UI revamp, second pass

- **Admin side menu:** administrators now navigate from a left menu grouped as Work (Overview, Requests, Connections), Directory (Organisations, Import, Sectors, Announce) and Oversight (Search, Reports, Activity, Status, Staff), with the waiting-count badges kept. The top bar for admins only holds Notifications, Help, Account and Sign out. On phones the menu becomes a sideways-scrolling strip. Companies and charities keep the top bar.
- **Charity cards** show the charity's first photo across the top, or a green monogram of its name when it has no photo (`CharityMark`).
- **Sign-in style pages** (sign in, request access, forgot and reset password) share one green side panel (`AuthSide`).

### UI revamp, third pass

- **Charity profile** opens with a green heading block (kicker, name, country and sectors), then the story and photos on the left and a sticky "key facts" panel on the right (charity number, country, sectors). On phones the facts come first.
- **Admin overview and reports** use the same number strip as the company dashboard.
- **FAQ and other expandable panels** show a + / − marker.

## Shortlist notes and connection history

- A company can keep a private note (up to 500 characters) on each shortlisted charity. It appears on the company
  dashboard, the compare page, the shortlist CSV and the company's own data download. It is deliberately left out of
  WAJIBU's screens, the admin backup and organisation copies. Removing a charity from the shortlist deletes its note.
- Every status change and internal-note change on a connection request is recorded (`ConnectionEvent`). Admins see
  the full history on the Connections page. Companies only ever get the status entries, which date the progress steps.
- Requests made before this was added have no recorded history.

## Two-step sign-in (WAJIBU administrators)

- Each administrator turns it on under Security in the admin menu (needs an authenticator app: scan the QR code or type the key). After the password
  they are asked for a 6-digit code. Eight one-time recovery codes are shown once when it is switched on.
- The key is stored encrypted with `SESSION_SECRET`. **If you ever change `SESSION_SECRET`, app codes stop working**:
  sign in with a recovery code, turn two-step off and set it up again.
- Lost phone: use a recovery code, or ask another administrator to choose "Turn off two-step" on the Staff page.
- Only administrator, with phone and recovery codes both lost: run this in the database console (Neon SQL editor),
  with your own address, then sign in with your password:

  ```sql
  UPDATE "User" SET "totpSecret" = '', "totpEnabledAt" = NULL, "totpRecovery" = '' WHERE lower(email) = 'admin1@wajibu.uk';
  ```
