# WAJIBU launch security

The five documents to have before real charities and companies use the portal. Last checked 17 December 2026.

## 01 Security rules

### 1.1 What people type in

| Where | What is accepted |
| --- | --- |
| Sign in | A valid email address and a password up to 200 characters |
| Sign-in code | Six digits, checked on the server, 5 tries |
| Request access | Checked field by field with length limits, a bot trap, 3 per email a day, 20 an hour site wide |
| Newsletter | A valid email address, a bot trap, 100 new addresses an hour |
| Contact forms | Length limits, consent tick, a bot trap. Delivered by Web3Forms |
| Database | All queries go through Prisma, so typed text is never run as SQL |

### 1.2 Passwords and keys

- Passwords are stored only as bcrypt hashes. New ones need 12 characters, upper case, lower case and a number, and must not appear in known data leaks.
- Keys live in Vercel environment variables, never in the code. `.env` files are not committed.
- The Web3Forms key in the website code is a public key by design. It can only send mail to the WAJIBU inbox.

### 1.3 Also required

- [x] Locked for 15 minutes after 5 wrong passwords (and after 25 from one network address)
- [x] Emailed code at every sign-in
- [x] HTTPS on every page, with HSTS
- [x] Security updates every month (Dependabot, `.github/dependabot.yml`)

## 02 Login rules

### 2.1 Who signs in

WAJIBU staff, charities and companies. Accounts are created by WAJIBU only; nobody can register themselves. Each WAJIBU staff member has their own login. Each organisation has a nominated administrator.

### 2.2 How long they stay in

- Signed out after 30 minutes without activity.
- Signed out after 8 hours in any case.
- Changing or resetting a password signs out every other device.
- Deactivating a login or suspending an organisation removes access on the next click.

### 2.3 What each person can see

| | Own profile | Published charities | Other companies | Connection notes by WAJIBU | Admin area |
| --- | --- | --- | --- | --- | --- |
| WAJIBU staff | All | All | All | Yes | Yes |
| Company | Yes | Yes | No | No | No |
| Charity | Yes | No | No (counts only, never names) | No | No |

## 03 Data rules

### 3.1 What it keeps

| Data | Kept |
| --- | --- |
| Name, work email, organisation details | Yes |
| Passwords | bcrypt hash only |
| Sign-in codes | Never stored; a keyed fingerprint sits in the person's browser for 10 minutes |
| Password reset links | Hash only, works once, 1 hour |
| Charity photos | Yes, shown only to signed-in people allowed to see that charity |
| Activity log | Who did what and when; failed sign-ins with the email and network address tried |
| Card or bank details | Never. The portal takes no payments |

### 3.2 How it is processed

Sent over HTTPS, stored in Neon Postgres (encrypted at rest by Neon), emails sent through Resend. People can download their own data and ask for deletion from their portal.

### 3.3 Rules by country

| Country | Law |
| --- | --- |
| United Kingdom | UK GDPR and the Data Protection Act 2018 |
| European Union | GDPR, for organisations or people in the EU |
| Elsewhere (for example Kenya) | Local law, for example the Kenya Data Protection Act 2019 |

WAJIBU should have a solicitor confirm the privacy policy and check whether it must register with the ICO.

## 04 Threat map

| Way in | Risk | Protection | Automated test |
| --- | --- | --- | --- |
| Login page | High | 5-try lock, emailed code, leaked-password block | Passing (`npm run smoke`) |
| Admin area | High | Role checked on the server on every page and action, auto sign-out | Passing (`npm run smoke`) |
| Public forms | High | Validation, bot traps, rate limits | Unit tests for the limits; bot traps checked in code |
| File upload | Medium | Staff only, images only, 5 MB; CSV import 1 MB | Passing (`npm test`, `npm run smoke`) |
| Database | High | Not reachable from the browser; Prisma queries; admin-only backup download | Passing (`npm run smoke`) |

These are our own tests. They are not an independent penetration test; book one before holding sensitive client data.

## 05 Checklist

### 5.1 Before launch

| Item | Proof | Done |
| --- | --- | --- |
| Security rules | Code review, `npm test` | Yes |
| Login rules | `npm run smoke` (lock, codes, auto sign-out, roles) | Yes |
| Data rules | Section 03, privacy policy | Yes, solicitor review outstanding |
| Threat map | `npm test`, `npm run smoke` | Yes, independent pen test outstanding |

### 5.2 The 18 settings

| Setting | Status |
| --- | --- |
| 1. Confirm emails | Done: every sign-in needs a code from the person's inbox |
| 2. Password leaks | Done: checked against Have I Been Pwned |
| 3. Password length | Done: 12 characters minimum |
| 4. Signup captcha | No open sign-up. Bot traps and rate limits on the public forms |
| 5. Safe redirects | Done: after sign-in only `/portal` and `/admin` paths are followed |
| 6. Auto log out | Done: 30 minutes idle, 8 hours maximum |
| 7. Private buckets | Done: no public bucket; photos need a signed-in, permitted user |
| 8. Cap upload size | Done: 5 MB photos, 1 MB imports |
| 9. Limit API keys | **Owner to do:** in Resend, make sure the key is "Sending access" only |
| 10. Fraud checks | Not needed until the site takes payments |
| 11. Registrar lock | **Owner to do:** in GoDaddy, turn on domain lock and two-step login for wajibu.uk |
| 12. Secret scans | History scanned for common key formats, none found. **Owner to do:** switch on secret scanning and push protection in GitHub |
| 13. Protect main | **Owner to do:** in GitHub, block force pushes and deletion of `main` |
| 14. Package alerts | Monthly updates added. **Owner to do:** switch on Dependabot alerts in GitHub |
| 15. Own logins | Done: one login per person for staff. Never share the admin password |
| 16. Remove access | Done: Deactivate on the Staff page, Suspend on an organisation |
| 17. Signup spikes | Done: hourly limits, and admins are told of every access request |
| 18. List every key | Below |

### 5.3 Every key

| Key | What it opens | Kept in |
| --- | --- | --- |
| `DATABASE_URL`, `DIRECT_URL` | The database | Vercel |
| `SESSION_SECRET` | Signs sign-in sessions and codes | Vercel |
| `RESEND_API_KEY` | Sending email as WAJIBU | Vercel |
| `CRON_SECRET` | Triggers the weekly digest | Vercel |
| `ADMIN_PASSWORD`, `RESET_ADMIN_PASSWORD` | Only used to create or recover the first admin | Should not stay set once used |
| `GOOGLE_SITE_VERIFICATION` | Nothing; proves site ownership to Google | Vercel |
| Web3Forms access key | Sending form messages to the WAJIBU inbox only | Public, in the website code |

If any private key is ever seen by someone who should not have it, replace it at the provider and update it in Vercel.

### 5.4 Sign-off

Approved for launch by:

Builder: ____________________  Date: ________

Owner: ____________________  Date: ________
