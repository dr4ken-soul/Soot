# Soot: Application Blueprint

**Status:** Approved at Gate 9 (revision 2). Companion to FRONTEND_SPEC.md. The build is not yet authorised. Items marked **verify at build** must be confirmed against the current primary source when the build starts. Nothing here assumes a live result.

## 0. Complete implementation rule

This is a command, not advice. Any agent reading this file must follow it.

When the owner says "build completely", implement everything from beginning to end: every requested feature, function, integration, configuration and deployment. Live integrations are required, not local-only or mock versions.

Nothing may be skipped, postponed or left unfinished. Run all possible tests, verify functionality and fix every issue found.

The only acceptable remaining steps are (1) `.env` credentials or secrets that require the owner's input, and (2) final live testing or confirmation that requires the owner's participation.

Never claim a task is complete while any implementation remains unfinished. If genuinely blocked, explain the blocker and exactly what is needed.

**Definition of done:** everything requested is fully built, integrated both locally and live, configured and verified, with nothing outstanding except the two permitted steps above.

## 1. Scope

Soot has no payments. Readers never sign in. Anyone can create an account and sign in, but only accounts marked as staff can see the staff page and hide reports. Soot serves a published flaring dataset as static files, answers questions from that dataset through a server route, and accepts photo reports that are classified by Groq and stored in Supabase.

**In scope:** the map; the site detail; the Ask panel; the report flow; the staff page; the method page; the offline shell; the data pipeline; the four integrations (Groq, Supabase, OpenFreeMap, Deployxa).

**Out of scope:** reader accounts and saved reader data; moderation tooling beyond hiding a report on the staff page; real-time satellite data; paid tiers; advertising; data sale.

## 2. Architecture overview

```
Browser (PWA)
  |-- static app shell (cached by service worker)
  |-- static dataset JSON (cached, versioned by manifest)
  |-- OpenFreeMap vector tiles (direct, public, no key)
  |-- /api/* (same origin, server only)
         |
         v
Next.js server (Deployxa)
  |-- /api/sites ............ reads dataset JSON
  |-- /api/sites/[id] ....... reads dataset JSON
  |-- /api/ask .............. figures table -> Groq chat completion
  |-- /api/report ........... photo -> Groq vision -> Supabase row and photo
  |-- /staff ................ sign-up or sign-in dialog (Supabase Auth); staff page for staff accounts
         |
         +--> Groq API (qwen/qwen3.8-27b, Zero Data Retention on)
         +--> Supabase (Postgres for report rows; Storage for photos; service key on server only)
         +--> Supabase Auth (sign-up, sign-in, confirmation and reset)
```

Data flows in one direction for reading: published files, through the ingest, into the dataset, into the API or the static bundle. Reports flow out through the server only. The browser never holds a service key.

## 3. Routes

| Route | Screen | Rendering | Data | Notes |
|---|---|---|---|---|
| `/` | Map (opening screen) | Server shell; client map | `/api/sites` for the chosen year | URL restores site, view and panel |
| `/site/[id]` | Site detail (full page on phones) | Server-rendered | Dataset, read at build for each site | 404 for unknown IDs |
| `/report` | Report flow | Client | `/api/report` on submit | Full page on phones; right column on desktop |
| `/method` | Method page | Static | None | Pipeline diagram inline SVG |
| `/staff` | When signed out: sign-up or sign-in dialog. When signed in as staff: list reports and hide a report | Client; Supabase Auth | `reports` and `staff_members` tables | Not indexed; staff accounts only |
| `/reset-password` | Set a new password from a reset link | Client; Supabase Auth | None | Not indexed; valid reset link only |
| `/auth/callback` | Completes email confirmation and password reset, then redirects | Route handler; Supabase Auth | None | Not indexed |
| `/api/sites` | Figures for one year | Route handler | Dataset JSON | Read-only; cacheable |
| `/api/sites/[id]` | Full yearly series for one site | Route handler | Dataset JSON | Read-only; cacheable |
| `/api/ask` | Question answers | Route handler | Figures table; Groq | Not cacheable |
| `/api/report` | Submit a photo report | Route handler | Groq; Supabase | Not cacheable; a repeat request ID within 60 seconds returns the original result |
| `/api/staff/hide` | Hide a report and delete its photo | Route handler | Supabase | Signed-in session and a `staff_members` row required (401 or 403 otherwise); not cacheable |

**URL state:** `/?site=<id>&year=<yyyy>&view=<lng>,<lat>,<zoom>&panel=ask|report`. Replacing the URL on each change keeps the browser history clean; the map pushes history only when the selected site changes.

## 4. Project structure

```
soot/
├── assets/
│   └── soot-icon.png              owner's symbol; the master for every logo and icon (committed, never served)
├── app/
│   ├── layout.tsx                 root layout; loads the three fonts via next/font; sets lang="en-GB"; links the favicon and touch icons
│   ├── globals.css                Tailwind v4 @theme tokens; focus and reduced-motion rules
│   ├── page.tsx                   map screen shell
│   ├── site/[id]/page.tsx         site detail
│   ├── report/page.tsx            report flow
│   ├── method/page.tsx            method page
│   ├── api/sites/route.ts         GET annual and monthly figures
│   ├── api/sites/[id]/route.ts    GET one site
│   ├── api/ask/route.ts           POST question
│   ├── api/report/route.ts        POST report
│   ├── api/staff/hide/route.ts    POST hide a report (staff only)
│   ├── auth/callback/route.ts     completes email confirmation and reset
│   ├── sign-in/page.tsx           sign-up and sign-in forms (used by the staff dialog)
│   ├── reset-password/page.tsx    set a new password
│   ├── staff/page.tsx             sign-in dialog when signed out; report list when staff
│   └── manifest.ts                PWA manifest
├── proxy.ts                       Next.js 16 proxy, beside app/: refreshes the session cookie and guards staff routes
├── components/
│   ├── map/                       MapCanvas, FlareLayer, SiteList (visually hidden), ZoomControls, Attribution
│   ├── rail/                      SiteDetail, SeriesChart, FiguresTable
│   ├── ask/                       AskPanel, AnswerItem, PeriodChips
│   ├── report/                    ReportFlow, PhotoPicker, LocationPin, ConfirmDialog
│   ├── shell/                     SideNav, TopBar, MenuSheet, OfflineBanner, Footer
│   └── ui/                        Button, Sheet, Dialog, Skeleton, StatusLine
├── lib/
│   ├── dataset/                   loader, types, period index
│   ├── ask/                       figures-table builder, prompt builder, answer parser
│   ├── report/                    validation, Groq classifier, Supabase client
│   ├── http/                      timeouts, retry with back-off, request IDs
│   └── env.ts                     typed, server-only environment access
├── data/
│   ├── dataset.json               normalised figures (generated by the ingest)
│   └── manifest.json              release identifier, checksums, date range, ingest date
├── scripts/
│   ├── ingest.ts                  published files -> dataset.json and manifest.json
│   └── icons.ts                   resizes the logo master into the icon sizes (section 4.1)
├── public/
│   ├── sw.js                      service worker (generated at build)
│   ├── icons/                     generated at build from assets/soot-icon.png (section 4.1)
│   ├── mockups/                   device mockup images (WebP and PNG), exported from design/mockups/ (DEVICE_MOCKUP_GUIDE.md section 6)
│   └── fallback/outline.json      outline GeoJSON for the basemap fallback (Natural Earth, public domain)
├── design/
│   └── mockups/                   Blender source files, exported renders and ATTRIBUTION.md (DEVICE_MOCKUP_GUIDE.md)
├── .github/
│   └── workflows/keep-alive.yml   daily Supabase keep-alive (BUILD_GUIDE section 2, phase 13)
├── README.md                      public repository README, matching the approved copy (BUILD_GUIDE section 6)
├── .env.example                   variable names only; no values
└── .env.local                     owner's values; git-ignored
```

### 4.1 Logo and icons

The owner's symbol is `assets/soot-icon.png` in https://github.com/dr4ken-soul/Soot (branch `main`). It is the only source for every logo and icon. The file is 1254 by 1254 pixels, opaque, with its own off-white background.

| Output | Size (px) | Where used |
|---|---|---|
| Header logo | 192 file, shown at 40 by 40 | Top bar and side navigation, `/icons/soot-icon-192.png` |
| Favicon | 16, 32 and 48 (ICO) | Browser tab; made from the tight crop below |
| Apple touch icon | 180 | iOS home screen |
| PWA icons | 192 and 512 | Manifest (`app/manifest.ts`), declared with purpose `any` |

Build step: `scripts/icons.ts` resizes the master with `sharp` (section 12) into `public/icons/soot-icon-<size>.png`. The master is never copied into `public/`. Maskable variants are not made unless the owner approves them.

**Favicon crop:** the favicon sizes come from a tight crop of the master. The crop is the symbol's bounding box, with a 6% margin on each side, taken as a square on the master's own background colour, then resized. At 16 pixels the full master leaves the flame about two pixels wide. The crop makes the symbol about 1.9 times larger in the frame. It changes the framing only; the symbol is not redrawn, recoloured or altered.

**Verify at build:** that the 16 pixel favicon keeps the flame visible, checked at eight times magnification against the preview. Record the result, and report it to the owner before deployment if it does not. Do not alter the symbol to suit the size.

## 5. Data pipeline

### 5.1 Source files

The published EOG VIIRS Nightfire summaries (approved), release MYC25Q4 version 1.0, from Zenodo record 23091822 (DOI 10.5281/zenodo.23091822), published 1 October 2026. File names, counts and date ranges are verified at build, because the Zenodo file list could not be read during research. Files used:

1. `annual_flare_site_records.csv`: annual volume for each of 27,229 sites, 2012 to 2025.
2. `annual_country.csv` and `annual_global.csv`: annual country and global volumes.
3. `monthly_global.csv` and `monthly_selected_countries.csv`: monthly volumes for the world, and for Russia, Iraq, Venezuela, Libya and Iran, March 2012 to December 2025.

Monthly volumes per site are not published in this release. The site-level file is annual, as the preprint's Data Availability statement describes. Site charts therefore show years. Citation: Zhizhin, M.; Ghosh, T.; Gleason, G.; Elvidge, C. D.; Bazilian, M. (2026), version 1.0, Zenodo, doi:10.5281/zenodo.23091822.

Licence: CC BY-NC 4.0, non-commercial, attributed. Only published summaries are used. The underlying satellite detections are not accessed.

**Checked at build:** the ingest downloads the files, verifies each one against `CHECKSUMS.sha256`, reads the units and columns from `data_dictionary.csv`, and stops with the named error (section 5.4) on any mismatch.

### 5.2 Normalised tables

```ts
// lib/dataset/types.ts (shape; field names may change after verification at build)
export type Site = {
  id: string;        // stable identifier from the release, prefixed s_
  name: string;
  country: string;   // ISO 3166-1 alpha-2 where the release gives it
  lat: number;       // decimal degrees, WGS 84
  lng: number;
};

export type AnnualFigure = {
  siteId: string;
  year: number;      // 2012 to 2025 for this release
  volume: number;    // in the unit given by the manifest
};

export type MonthlyFigure = {
  scope: string;     // 'global' or an ISO 3166-1 alpha-2 country code
  year: number;
  month: number;     // 1 to 12
  volume: number;
};

export type Manifest = {
  release: string;        // release identifier as published
  unit: string;           // unit of volume, verified at build
  yearRange: [number, number];
  sites: number;
  annualRows: number;
  monthlyRows: number;
  checksums: Record<string, string>;  // SHA-256 of each source file
  ingestedAt: string;     // ISO 8601
};
```

### 5.3 Build-time steps

1. Read each source file. Compute its SHA-256 and record it.
2. Parse, validate column names and types. Reject unknown columns with a named error.
3. Normalise: trim names, convert coordinates to decimal degrees, drop rows with no volume (and count them in the manifest).
4. Build the annual index keyed by site and year, and the monthly index keyed by scope and `year-month`, so each query is one lookup.
5. Compute the volume range for the flare-point scale (section 5.1.1 of the spec) across the whole dataset.
6. Write `dataset.json` and `manifest.json`.
7. Write a summary: sites, annual rows, monthly rows, dropped rows, year range. Compare with the published totals where the release gives them.

### 5.4 Ingest failure rules

| Condition | Behaviour |
|---|---|
| Checksum does not match the recorded release | Stop. Report the file and the expected and found values. |
| Missing column | Stop. Name the column and the file. |
| Coordinates outside valid range | Drop the row; count it; the manifest records the count. |
| Unit not recorded | Stop. The unit is required for the interface. |
| Totals differ from the published totals | Stop. Report the difference. |

## 6. API contracts

All routes return JSON, use UTF-8, and set `Cache-Control` as listed. Errors use one shape:

```json
{ "error": { "code": "invalid_year", "message": "Year must be between 2012 and 2025." } }
```

### 6.1 `GET /api/sites?year=YYYY`

- Cache: `public, max-age=86400, stale-while-revalidate=604800` (the dataset changes only with a new release).
- Success `200`:

```json
{
  "year": 2024,
  "unit": "as recorded in the manifest",
  "release": "release identifier",
  "sites": [
    { "id": "s_0001", "name": "Site name", "lat": 4.8, "lng": 7.0, "volume": 1234.5 }
  ]
}
```

- Errors: `400 invalid_year` when the year is not a whole number from 2012 to 2025.
- An empty `sites` array is valid and means no site has a figure for that year.

### 6.2 `GET /api/sites/[id]`

- Cache: as 6.1.
- Success `200`: the site, plus `series`, an array of `{ year, volume }` ordered by year.
- Errors: `404 unknown_site`.

### 6.3 `POST /api/ask`

Request body (JSON):

```json
{
  "question": "string, 1 to 300 characters after trimming",
  "scope": { "years": [2024], "siteIds": ["optional list, up to 50 identifiers"] },
  "requestId": "client-generated UUID v4"
}
```

Processing:

1. Validate length, years and site identifiers. Reject with `400`.
2. Build the figures table for the scope: one row per site and year for site figures, and one row per scope and month for the world and country series, with the fields needed to cite each value. If the scope is empty or too large (over 2,000 rows), return `400 scope_too_large` and ask the reader to narrow it.
3. Send to Groq chat completions with the system instruction (section 6.3.1) and the table as JSON.
4. Parse the reply. The model must return JSON with `answerable`, `answer` and `periodsCited`.
5. Check every cited period (a year, or a year and month) exists in the table. If any cited period is missing, return `cannot_answer` rather than the model's answer.
6. Return the result.

Responses:

```json
{ "status": "answered", "question": "echoed question", "answer": "string", "periodsCited": ["2024-06", "2024"] }
```

```json
{ "status": "cannot_answer", "question": "echoed question", "message": "The published figures cannot answer this question." }
```

```json
{ "status": "timeout", "question": "echoed question" }
```

```json
{ "status": "error", "question": "echoed question", "message": "We could not answer right now. Try again." }
```

Timeouts: the server aborts the Groq call after 10 seconds and returns `timeout`. The client separately offers a retry after 10 seconds of waiting (approved).

#### 6.3.1 System instruction (summary)

The instruction tells the model that it may use only the table provided, must answer in plain English, must list the years and months it used, must return `answerable: false` when the table does not support an answer, and must never estimate, interpolate or extrapolate. It must not mention any figure that is not in the table. The full instruction is written in `lib/ask/prompt.ts`.

### 6.4 `POST /api/report`

Request: `multipart/form-data`.

| Field | Type | Rule |
|---|---|---|
| `photo` | File | JPEG or PNG, at most 8 MB, verified by magic bytes, not the file name |
| `lat` | number | -90 to 90 |
| `lng` | number | -180 to 180 |
| `note` | string | optional, at most 280 characters |
| `requestId` | string | client-generated UUID v4 |

Processing:

1. Validate every field. Reject with `400`.
2. Check the request identifier against a 60-second in-memory window. A repeat returns the original result (`200`, same `reportId`) and submits nothing.
3. Classify the photo with Groq (`qwen/qwen3.8-27b`, Zero Data Retention on). The classification is one of `flare`, `not_a_flare`, `unclear`, or `not_classified` if the model fails. It does not decide publication.
4. Upload the photo to the private Supabase Storage bucket `report-photos`, then insert a row in the `reports` table with the photo path, the coordinates, the note, the classification, the time, the label `resident_report`, and `state` set to `published`. If the insert fails, the uploaded photo is removed.
5. Return the result.

Responses:

```json
{ "status": "published", "reportId": "string", "classification": "flare | not_a_flare | unclear | not_classified" }
```

```json
{ "status": "failed", "message": "We could not send your report. Your photo is still here. Try again." }
```

If Groq fails, the report is still submitted, with `classification: "not_classified"`. If Supabase fails, the server returns `failed` and stores nothing.

**Photo retention (delegated):** the photo lives only in the private Supabase Storage bucket `report-photos`, for as long as the report's `state` is `published`. When staff hide a report, the same request first removes the photo with `storage.remove`, and only when that succeeds sets `state` to `hidden`. If the removal fails, the report stays published and staff are told. Supabase documents that deletion is permanent. Photos of hidden reports are never served, and photo links expire after 10 minutes.

## 7. Integrations

### 7.1 Groq

- **Purpose:** photo classification (`/api/report`) and Ask answers (`/api/ask`).
- **Model:** `qwen/qwen3.8-27b` for both (approved).
- **Privacy:** Zero Data Retention on the owner's account (confirmed by the owner).
- **Endpoint:** `https://api.groq.com/openai/v1`, chat completions, confirmed on console.groq.com. Vision input accepts up to 3 images per request, each counted as 2048 input tokens (confirmed on the model page). Read the account's rate limits at build and do not hard-code them.
- **Status:** Groq lists `qwen/qwen3.8-27b` as Preview. The owner has tested it and uses it in this project. A failed call follows the rules in section 6.4.
- **Auth:** `GROQ_API_KEY`, server-side only.
- **Timeouts:** 10 seconds per call (Ask); 15 seconds per call (classification).
- **Retries:** rate-limit responses (HTTP 429) retry up to three times with back-off of 1, 2 and 4 seconds, then return a failure to the caller. Other server errors retry once.
- **Concurrency:** a server-side semaphore limits simultaneous calls to a small number (set at build after verifying the account's limits).

### 7.2 Supabase

- **Purpose:** report rows, photo storage and staff sign-in. Its documented `storage.remove` call deletes a photo permanently, and its documented table queries filter rows by state, which together meet the retention rule in section 6.4.
- **Auth:** the project URL and anon key are public by design (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`). The service role key is server-only (`SUPABASE_SERVICE_ROLE_KEY`). The public client reads published rows only, under row-level security.
- **Account flow (approved 22 and 23 December 2026):** anyone can create an account with email and password (at least 8 characters). Email confirmation is required before the first sign-in. Forgot password sends a reset link that opens `/reset-password`. The session lasts up to 3 days and ends on sign-out. Supabase's sign-up, OTP and reset endpoints allow 30 requests per IP every 5 minutes by default, which the app does not change.
- **Resend:** a new confirmation link can be requested from the sign-up confirmation message and from the sign-in form. A reset link can be requested again after the same 60-second gap. Supabase allows one email per address every 60 seconds (set through `smtp_max_frequency`, which the owner sets to 60). There is no cap on the number of links over time.
- **Staff flag:** table `staff_members` with `user_id uuid primary key references auth.users(id) on delete cascade`, row-level security on, and no policy that lets a signed-in user write to it. The server reads it with the service role key. The owner makes a person staff by adding one row with that person's user ID in the Supabase Table Editor. New accounts have no row and are readers.
- **Server checks:** `/api/staff/hide` and the staff data call verify the session with `auth.getUser()`, then look up `staff_members`. No session returns 401. A session without a staff row returns 403.
- **Email delivery:** custom SMTP through the owner's Gmail (`smtp.gmail.com`, port 465, with a Gmail app password, which requires 2-Step Verification). Supabase's built-in email is limited to 2 emails per hour and is not used. Configured under Authentication settings in Supabase.
- **Redirects:** Site URL is `APP_ORIGIN`. Redirect URLs include `APP_ORIGIN/auth/callback` and `APP_ORIGIN/reset-password`.
- **Pattern reference:** the account pages follow the approach of Cautio (github.com/dr4ken-soul/Cautio, CHANGE_002 Revisions A.2 to A.7 and `proxy.ts`). Soot's copy and code are written for Soot.
- **Project:** created in the owner's Supabase account on the free plan. Limits confirmed on supabase.com/pricing: 500 MB database, 1 GB file storage, 50 MB maximum upload (the app caps uploads at 8 MB), and free projects pause after one week of inactivity.
- **Tables and bucket:** table `reports` with `id`, `photo_path`, `lat`, `lng`, `note`, `classification`, `submitted_at`, `label` (`resident_report`), `state` (`published` or `hidden`). Bucket `report-photos`, private.
- **Hiding:** the staff page calls `/api/staff/hide`, which checks the staff row, then removes the photo first and then sets `state` to `hidden`, in one request. A failed removal leaves the report published and returns an error to staff. Public reads filter on `state = 'published'`, enforced by row-level security as well as by the query.
- **Timeouts:** 10 seconds; one retry on a server error.
- **Keep-alive:** a scheduled GitHub Actions workflow in the repository calls the project's REST endpoint once a day, so the free project is not paused.

### 7.3 OpenFreeMap

- **Purpose:** the basemap, drawn by MapLibre GL JS.
- **Auth:** none. No key, no account (verified).
- **Limits:** the public instance has no limit on map views or requests. The app does not bulk download, so the bulk-download limits (tile count, size and parallel requests) are checked at build. The browser loads tiles normally.
- **Attribution:** required. "OpenFreeMap © OpenMapTiles Data from OpenStreetMap" shown on the map and in the footer.
- **Service risk:** no service guarantee. Fallback in section 8.4.
- **Dark style:** `https://tiles.openfreemap.org/styles/dark`, confirmed on openfreemap.org. The attribution text above is the wording OpenFreeMap gives for required credit.

### 7.4 Deployxa

- **Purpose:** hosting the Next.js application and its server routes.
- **Plan:** free plan (approved). Limits listed by Deployxa (October 2026): 3 projects, shared CPU, 512 MB RAM, 1 GB storage, 1 concurrent build, and custom domains with HTTPS. No deployment cap is listed. The CLI is `@deployxa/cli` (npm), with login, deploy, rollback, domains, logs and environment variable commands. The builder re-reads the limits at first deploy and records them.
- **Auth:** the owner's Deployxa account. The CLI session is created by the owner, not stored in the repository.
- **Environment variables** set in Deployxa: `GROQ_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_ORIGIN`.

## 8. Errors, offline behaviour and fallbacks

### 8.1 Error catalogue

| Source | Error | User sees | Recovery |
|---|---|---|---|
| `/api/sites` | Network failure | Saved figures from the service worker cache, with the offline banner | Automatic on reconnect |
| `/api/sites` | `invalid_year` | Not shown; the year selector offers only 2012 to 2025 | None needed |
| `/api/ask` | `timeout` | "This is taking longer than expected." Retry after 10 seconds | Retry |
| `/api/ask` | `cannot_answer` | "The published figures cannot answer this question." | Rephrase |
| `/api/ask` | `error` | "We could not answer right now. Try again." | Try again |
| `/api/sites/[id]` | `unknown_site` | The site page shows the not-found page | None needed |
| `/api/ask` | `scope_too_large` | "Narrow the question to fewer sites or years." | Narrow scope |
| `/api/report` | `400` validation | Field-level message beside the field | Correct the field |
| `/api/report` | `failed` | "We could not send your report. Your photo is still here. Try again." | Try again |
| Groq | 429 after retries | As the Ask or report outcome above | Try later |
| Map tiles | Failure | "The basemap could not load. Flare points are still shown." Outline fallback | Automatic retry |
| Any | Unhandled | "This part of the page could not load." | Reload the panel |

### 8.2 Route-level error boundaries

Each panel has its own error boundary, so a failure in the Ask panel never blanks the map or the rail. The boundary logs the error type and a request identifier, never the photo, the note or the question text.

### 8.3 Offline behaviour (approved)

- The service worker caches the application shell (HTML, CSS, JavaScript, fonts, icons) on install.
- The dataset (`dataset.json`) and the manifest are cached with a version key, so a new release replaces the old cache.
- `/api/sites` and `/api/sites/[id]` use stale-while-revalidate: saved figures show immediately; a fresh copy replaces them when the network returns.
- `/api/ask` and `/api/report` are never cached. Offline, the Ask panel shows the offline message and the report flow blocks submission (approved: reports need a connection; no queue).
- The offline banner appears when `navigator.onLine` is false or a request fails with a network error. It clears when a request succeeds.

### 8.4 Basemap fallback

If the OpenFreeMap style fails to load within 8 seconds, the map switches to the outline fallback: country and coastline vector data bundled as `public/fallback/outline.json`. The flare points remain drawn on top. The message "The basemap could not load. Flare points are still shown." appears once, and the map retries the style when the connection returns.

## 9. Security and privacy

- **Secrets:** every key lives in `.env.local` locally and in Deployxa's environment settings live. No key is referenced from a client component. Before deployment, the build output is searched for each key's prefix. Any match stops the deployment.
- **Headers:** the server sets `Content-Security-Policy` allowing `self` for scripts and styles, `https://tiles.openfreemap.org` for the map style and tiles, and `blob:` and `data:` for images. It sets `Strict-Transport-Security`, `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`. **Verify at build:** the exact domains the style requests.
- **Uploads:** photos are checked by content, not file name. Files over 8 MB are rejected before they are read into memory.
- **Logging:** the application does not log photos, notes, questions or coordinates. Logs record the route, status, duration and request identifier.
- **Personal information:** photos may show people or homes. The interface asks residents to leave them out (approved copy). The application does not perform facial recognition or identity matching.
- **Retention:** photos are kept only while a report is published (section 6.4).
- **Licence posture:** non-commercial (delegated). No advertising, no paid tier, no sale of data.

## 10. Client state

| State | Owner | Source of truth | Lifetime |
|---|---|---|---|
| Selected site, view, open panel | URL | Query string | Survives refresh |
| Year shown | URL | Query string (defaults to 2025, the latest year in the dataset) | Survives refresh |
| Site figures | Client cache | `/api/sites`, stale-while-revalidate | Until the next release |
| Ask question and answers | Ask component | `/api/ask` responses | Until the page closes |
| Report draft (photo, location, note) | Report component | Browser memory | Until submit or page close |
| Online status | Client | `navigator.onLine` and request outcomes | Live |
| Map camera | Map component | MapLibre state, mirrored to the URL | Live |

Drafts are not written to local storage. A refresh clears an unsent report draft, which keeps the browser free of residents' photos (privacy over convenience).

## 11. Performance budgets (approved; measured at test time)

| Measure | Budget |
|---|---|
| First contentful paint on a mid-range phone, 4G | Under 2.0 seconds |
| JavaScript for the map screen, compressed | Under 300 KB, excluding the map library |
| Map library | Loaded only on the map screen |
| Dataset JSON | Compressed size recorded in the manifest; loaded once per release |
| Flare-point render at 1,000 sites | No dropped frames during pan on a mid-range phone |

Measured with Lighthouse and the browser performance panel during testing.

## 12. Dependencies (approved; pinned at install)

| Package | Purpose | Licence | Install scope |
|---|---|---|---|
| `next` | Framework and server routes | MIT | Project |
| `react`, `react-dom` | UI | MIT | Project |
| `tailwindcss`, `@tailwindcss/postcss` | Styling and `@theme` tokens | MIT | Project (dev) |
| `maplibre-gl` | Vector map drawing | BSD-3-Clause | Project |
| `typescript` | Type checking | Apache-2.0 | Project (dev) |
| `zod` | Validation of request bodies and the dataset | MIT | Project |
| `@supabase/supabase-js` | Supabase client for report rows, photo storage and account sign-in | MIT | Project |
| `@supabase/ssr` | Session cookies for Next.js (server, proxy and client) | MIT | Project |
| `vitest` | Unit tests | MIT | Project (dev) |
| `@playwright/test` | End-to-end tests (desktop and phone emulation) | Apache-2.0 | Project (dev) |
| `@axe-core/playwright` | Accessibility checks in end-to-end tests | MPL-2.0 | Project (dev) |
| `sharp` | Resizes the logo master into the icon sizes (section 4.1) | Apache-2.0 | Project (dev) |

**Pinned at install:** the versions above are the npm latest on 22 December 2026 (`next` 16.5.3, `maplibre-gl` 6.23.1, `tailwindcss` 4.3.5, `sharp` 0.35.6). The lockfile records the exact installed versions, and each licence is checked against this table at install.

**Not used:** icon packages (icons are hand-authored SVG, approved); chart libraries (the chart is hand-built SVG, section 5.2.1 of the spec); any analytics or tracking package.

**Tools outside the application:** Blender 5.2 LTS (device mockups, see DEVICE_MOCKUP_GUIDE.md). It is not a runtime dependency.

## 13. Implementation sequence

Each step ends with its tests passing. A failing step blocks the next one.

1. **Ingest.** Write `scripts/ingest.ts`. Produce `dataset.json` and `manifest.json`. Verify totals against the published files. Test every failure rule in section 5.4.
2. **Data API.** Build `/api/sites` and `/api/sites/[id]`. Test every response shape and error in section 6.
3. **Theme.** Build the token theme, fonts and focus and reduced-motion rules. Check contrast of every token pair.
4. **Shell.** Side navigation, top bar, menu sheet, footer, offline banner.
5. **Map.** MapLibre with the OpenFreeMap style, the flare layer, zoom controls, the headline strip, the freshness line and attribution. URL state.
6. **Site detail.** Chart, figures table, year selector, empty-year state, desktop right column and phone page.
7. **Ask.** Figures-table builder, prompt, Groq call, answer validation (every cited period must exist), timeout, retry, stacked answers.
8. **Report and staff.** Validation, photo checks by content, confirmation dialog, request identifiers, Groq classification, Supabase submission, the staff page, hiding with photo deletion, outcomes.
9. **Method and footer.** Essay column, pipeline diagram, licence and attribution.
10. **Offline.** Service worker, cache versions, stale-while-revalidate for figures, offline banner, basemap fallback.
11. **Mockups.** Produce the device mockups from the built app (DEVICE_MOCKUP_GUIDE.md).
12. **Acceptance.** Every item in FRONTEND_SPEC section 13 and BUILD_GUIDE section 3.
13. **Deployment.** Deploy to Deployxa, verify the live URL, repeat the checks against it.

## 14. Blueprint-level acceptance

- Every route in section 3 resolves; the URL restores the selected state on refresh.
- Every API response matches section 6, including the error shapes.
- The Ask route never returns a value that is not in the figures table; every cited period exists in the table.
- The report route sends a photo only to Groq and Supabase, and a hide removes its photo from Supabase.
- Offline: saved figures show, the report flow shows the offline message and submits nothing.
- The build output contains no secret value.
- The account gates G1 to G10 (FRONTEND_SPEC section 5.8) pass, including resend after 60 seconds, unconfirmed sign-in refused, and hiding refused without a `staff_members` row.
- The dataset manifest matches the published totals.

## 15. Build-time checks (no decisions open)

- **Next.js version:** pinned at install. The package manager is npm, approved by the owner.
- **Logo:** supplied as `assets/soot-icon.png`. Favicon legibility at 16 pixels is checked at build (section 4.1).
- **Supabase keep-alive:** the daily workflow is written at build, and its first successful run is recorded.
- **Staff accounts:** anyone can sign up. The owner marks each staff member by adding their user ID to `staff_members` (section 7.2).
- **Dataset units and columns:** read from `data_dictionary.csv` at build, and recorded in the manifest.
- **Basemap outline source and licence:** Natural Earth, whose map data is in the public domain (naturalearthdata.com/about, read 22 December 2026). Source and licence are recorded at build.
