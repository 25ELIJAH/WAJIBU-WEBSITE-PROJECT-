# WAJIBU web app

The WAJIBU ESG advisory website and Charity Portal, built on **Next.js 15 (App Router) + React 19 + TypeScript**.

## Requirements

- Node.js 20 or newer

## Run locally

```bash
npm install
cp .env.example .env.local   # optional – defaults work without it
npm run dev                  # http://localhost:3000
```

## Charity portal

The site includes a private charity–company portal (`/login`, `/portal`, `/admin`). It needs a database and a
few environment variables before it works – see **[docs/PORTAL.md](docs/PORTAL.md)** for the decisions it implements,
local setup (`npx prisma migrate dev`, `npm run db:seed`), security notes and the go-live checklist.

## Build

```bash
npm run build
npm run start                # serves the production build on :3000
npm run typecheck
```

## Project structure

```
src/
  app/
    layout.tsx               html, body, fonts (Libre Caslon Display + Libre Franklin)
    (site)/                  the public website: one page.tsx per route, one stylesheet (site.css)
    (portal)/                the Charity and Company portal
    api/                     health, subscribe, cron, portal downloads
  components/site/           menu, hero, page header, footer and forms
  lib/                       site settings, form delivery, portal logic
public/
  images/                    logo and London photography
  videos/london.mp4          add the home page film here
```

## Images and video

- Website pictures live in `public/images` and are served through `next/image`, which resizes them for each screen
  and converts them to modern formats on Vercel. Add the largest version you have (about 2400px wide).
- The home page film is `public/videos/london.mp4` (H.264, 1920x1080, no sound, under 8 MB). Until it exists the
  London photograph is shown.
- Page top photographs are in `public/images/london`, chosen in `src/components/site/photos.ts`. Those from
  Wikimedia Commons must keep their credit on `/credits`.
- Portal photographs are stored in the database and served only to signed in users.

Old URLs (`/about.html`, `/index.html`) redirect to the clean routes (`next.config.ts`).

## Environment variables

See `.env.example`.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for metadata, `sitemap.xml`, `robots.txt` |
| `ANTHROPIC_API_KEY`, `AI_MODEL` | Reserved for the AI chat route (unused for now) |

## Deploy

### Vercel

```bash
npm i -g vercel
vercel          # first deploy / link the project
vercel --prod
```

Or import the repo at vercel.com/new – the Next.js preset is detected automatically
Add the variables from `.env.example` in
*Project → Settings → Environment Variables*.

### Netlify

```bash
npm i -g netlify-cli
netlify login
netlify init            # or: netlify link
netlify deploy --build --prod
```

Or connect the repo in the Netlify dashboard (build command `npm run build`; Netlify detects Next.js
and installs its official runtime automatically). Headers and redirects are defined in
`next.config.ts`, so no `_redirects` file or `netlify.toml` is needed.

## Adding AI features later

`src/app/api/chat/route.ts` is a documented stub returning `501`. Install the Vercel AI SDK
(`npm i ai @ai-sdk/anthropic`), set `ANTHROPIC_API_KEY`, and follow the comments in that file.
