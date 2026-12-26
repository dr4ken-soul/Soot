# Soot

Gas flaring records from EOG VIIRS Nightfire satellite estimates, 2012 to 2025.

- Live: https://soot-gules.vercel.app
- Map with yearly flaring volume per site, site detail pages, Ask panel (Groq), photo reports (Supabase), staff tools, method page, offline shell.

## Stack

Next.js 16, Tailwind v4, MapLibre GL JS, Supabase (reports, photos, staff auth), Groq (Ask + photo classification), Vitest.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Map, year select, side rail, hidden site list |
| `/site/[id]` | Full-page site detail with yearly chart |
| `/report` | Resident photo report flow |
| `/method` | Method, sources, licence |
| `/staff` | Staff sign-in and report moderation (noindex) |
| `/reset-password` | Password reset from email link |
| `/api/sites`, `/api/sites/[id]` | Year and site figures |
| `/api/ask` | Question answering from the figures table |
| `/api/report` | Photo classification and storage |
| `/api/staff/me`, `/api/staff/hide` | Session check, report moderation |

## Local setup

```bash
cp .env.example .env.local
npm install
npm run build
npm start
```

`npm run prebuild` re-ingests `data/source` into `data/dataset.json` and regenerates icons and `public/sw.js`.

## Environment

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GROQ_API_KEY`, `APP_ORIGIN`.

Supabase needs the `reports` and `staff_members` tables and a private `report-photos` bucket. Staff access is a row in `staff_members` with the person's auth user ID. A daily GitHub workflow (`.github/workflows/keep-alive.yml`) pings Supabase so the free project stays awake.

## Basemap fallback

If the OpenFreeMap style does not load within 8 seconds, the map switches to a bundled Natural Earth outline (`public/fallback/outline.json`, public domain) and shows "The basemap could not load. Flare points are still shown." It retries when the connection returns.

## Checks

```bash
npx tsc --noEmit
```

```bash
npm run build
```

```bash
npm test
```

```bash
npm run e2e
```

`npm test` runs 21 unit tests across `tests/api.test.ts` and `tests/ask-parse.test.ts`. `npm run e2e`
runs the Playwright suite in `tests/e2e` against the production build, at both approved breakpoints
(390px and desktop), and includes an axe scan of every route. The map page carries the full hidden
site list, so its scan takes a few minutes. Set `CHROMIUM_PATH` when the browser lives outside the
npm cache, and `E2E_BASE_URL` to run against a server that is already up. The account gates need
Supabase keys: without them the staff page reports that the account service is not configured and
those tests are skipped.

## Supabase schema (one-time)

Run `supabase/schema.sql` in the Supabase SQL editor. It creates the `reports` and `staff_members`
tables with row-level security on and no policies, so only the service role reaches them, grants the
service role its table privileges, brings an older `classification` column from `jsonb` to text, and
registers the private `report-photos` bucket. Confirm in Storage that the bucket is private.

Then, to make yourself staff: sign up at `/staff`, copy your user id from Supabase Authentication > Users, and insert one row into `staff_members` (user_id).
