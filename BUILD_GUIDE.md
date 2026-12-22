# Soot: Build Guide

> **Status: approved at Gate 9, not authorised for build.** This is a plan, not a log. Nothing below has been built. Do not write code, install packages, create accounts, produce mockups or deploy until the owner gives explicit authorisation.

## 0. Complete implementation rule

This is a command, not advice. Any agent reading this file must follow it.

When the owner says "build completely", implement everything from beginning to end: every requested feature, function, integration, configuration and deployment. Live integrations are required, not local-only or mock versions.

Nothing may be skipped, postponed or left unfinished. Run all possible tests, verify functionality and fix every issue found.

The only acceptable remaining steps are `.env` credentials or secrets that require the owner's input, and final live testing or confirmation that requires the owner's participation.

Never claim a task is complete while any implementation remains unfinished. If genuinely blocked, explain the blocker and what is needed.

**Definition of done:** everything requested is fully built, integrated both locally and live, configured and verified, with nothing outstanding except the two permitted steps above.

## 1. Before implementation

1. **Authorisation.** The owner approved the five documents at Gate 9. Explicit authorisation to begin the build is still required.
2. **Project location.** The repository is https://github.com/dr4ken-soul/Soot, branch `main` (provided). The package manager is npm, approved by the owner. The Next.js version is pinned at install (CLAUDE.md section 3).
3. **Accounts and keys.** The owner creates or confirms the Groq, Supabase and Deployxa accounts, and places the keys in `.env.local` and Deployxa's environment settings. In Supabase, the owner sets up email confirmation, the Site URL and redirect URLs (APP_BLUEPRINT section 7.2), custom SMTP through the owner's Gmail with an app password, and the sign-up email cooldown of 60 seconds. After the first staff sign-up, the owner adds that person's user ID to `staff_members`. The builder never requests, prints or commits a key or an app password.
4. **Live facts.** These were confirmed on 22 December 2026 and are recorded in APP_BLUEPRINT section 7 and DEVICE_MOCKUP_GUIDE.md. Re-check them only if the build starts after a new release: the Groq base URL and image input format; the Supabase free plan limits, Storage removal, sign-up setting and row-level security; the OpenFreeMap dark style URL and attribution; the Deployxa free plan limits and CLI commands; the vinish.dev model licence; the Blender 5.2 LTS support status; the `sharp` licence and version.
5. **Pre-build checks.** Confirm that `assets/soot-icon.png` is on `main`, and confirm the dataset release identifier. Record each blocker that remains.

## 2. Build sequence

Each phase ends with its tests passing. A failing phase blocks the next.

### Phase 1: Data
- Write `scripts/ingest.ts`. Produce `data/dataset.json` and `data/manifest.json`.
- Verify the totals against the published files.
- Test every failure rule in APP_BLUEPRINT section 5.4.
- **Done when:** the manifest matches the published totals and every failure test stops the ingest with the named error.

### Phase 2: API
- Build `GET /api/sites` and `GET /api/sites/[id]`, with the cache headers in APP_BLUEPRINT section 6.
- Test every response shape and error.
- **Done when:** every route matches APP_BLUEPRINT section 6 in unit and integration tests.

### Phase 3: Theme
- Build the token theme (FRONTEND_SPEC section 4), the three fonts through `next/font`, the focus and reduced-motion rules.
- Generate the favicon, touch and PWA icons from `assets/soot-icon.png` (APP_BLUEPRINT section 4.1).
- Check the contrast of every text and background pair in the token table.
- **Done when:** every pair in the contrast table meets its target (FRONTEND_SPEC section 9).

### Phase 4: Shell
- Side navigation, top bar with the logo, menu sheet, footer and offline banner, at every breakpoint in FRONTEND_SPEC section 12.
- **Done when:** the navigation works by keyboard and touch, and every breakpoint matches the layout specification.

### Phase 5: Map
- MapLibre GL JS with the OpenFreeMap dark style; the flare layer with the data-driven radius; zoom controls; the headline strip; the freshness line; attribution; URL state.
- Basemap fallback (APP_BLUEPRINT section 8.4).
- **Done when:** the map loads, selection moves the camera, the URL restores the state, and the fallback draws when the tiles are blocked.

### Phase 6: Site detail
- The SVG chart with the redraw; the figures table; the empty-year state; the year selector; the desktop right column and the phone page.
- **Done when:** the chart redraws within 300ms and the table matches the dataset for three sampled sites.

### Phase 7: Ask
- The figures-table builder; the Groq call; the citation check (every cited period must exist); the timeout and retry; stacked answers labelled by question.
- **Done when:** a question with an answer returns its periods cited; a question without one returns `cannot_answer`; a delayed model returns `timeout`; a cited period missing from the table is rejected.

### Phase 8: Report and staff
- Validation; content-based photo checks; the confirmation dialog; request identifiers; Groq classification; Supabase Storage and row write; the account flow (the two-choice dialog, sign-up, sign-in, email confirmation, resend with the 60 second gap, forgot and reset password, `/auth/callback`, `/reset-password`), the staff page limited to accounts in `staff_members`, `/api/staff/hide` (check the staff row, remove the photo first, then set the row to hidden; a failed removal leaves the report published), and the outcome copy. Gates G1 to G10 in FRONTEND_SPEC section 5.8 apply.
- **Done when:** every test in section 3 passes, and a test report appears in the Supabase reports table as a resident report.

### Phase 9: Method and footer
- The essay column; the pipeline diagram (inline SVG); the footer's attribution and licence lines; the closing prompt.
- **Done when:** the approved copy matches FRONTEND_SPEC section 10 exactly.

### Phase 10: Offline
- Service worker; versioned cache for the shell and dataset; stale-while-revalidate for figures; the offline banner; the report block offline.
- **Done when:** with the network off, the saved figures show and the report flow sends nothing.

### Phase 11: Mockups
- Follow DEVICE_MOCKUP_GUIDE.md sections 4 to 11. Produce M1, M2 and M3 from the production build.
- **Done when:** every check in DEVICE_MOCKUP_GUIDE section 8 passes and the attribution file is complete.

### Phase 12: Acceptance
- Run every item in FRONTEND_SPEC section 13 against the local build.
- **Done when:** all eighteen criteria in FRONTEND_SPEC section 13 pass, recorded with the date and the test that proved each one.

### Phase 13: Deployment
- Deploy to Deployxa. Verify the live URL. Repeat the acceptance checks against the live URL.
- Write the daily GitHub Actions keep-alive workflow for the Supabase project (APP_BLUEPRINT section 7.2), and record its first successful run.
- **Done when:** the live site passes section 4 below, and the keep-alive workflow has run successfully.

## 3. Test matrix

**Data.** Every ingested total matches the published files. Every site identifier is stable. The manifest holds the release identifier and every checksum.

**API.** Every route returns the documented shape. Invalid years and identifiers return the documented errors. The Ask route never returns a value outside the figures table.

**Ask panel.**
- An answerable question returns `answered` with its periods cited.
- An unanswerable question returns `cannot_answer`.
- A slow model returns `timeout`, and the client offers a retry after 10 seconds.
- A cited period that is not in the table is rejected and returns `cannot_answer`.
- Two answers that arrive out of order each show their own question.
- An empty or over-length question is blocked before any call is made.

**Report flow.**
- A file that is not JPEG or PNG, or that is over 8 MB, is rejected. A renamed file is rejected by its content.
- The send button is disabled while the request is in flight.
- A second request with the same identifier within 60 seconds returns the original result and submits nothing.
- A Groq failure still submits the report, with `not_classified`.
- A Supabase failure keeps the photo in the form and returns `failed`.
- A hidden report is not shown on the map.
- A failed photo removal when hiding leaves the report published and reports the failure.
- A signed-out visitor cannot reach `/api/staff/hide`, which returns 401; `/staff` shows the account dialog instead of report data.
- A signed-in account without a `staff_members` row cannot hide a report, and the API returns 403.
- Gates G1 to G10 (FRONTEND_SPEC section 5.8) each have a passing test.
- A sign-in with an address that has no account shows "Email or password is not right." and creates no account.
- Offline, the report flow shows the offline message and submits nothing.

**Map and interaction.**
- Drag, pinch, tap, wheel and the buttons behave as FRONTEND_SPEC section 8.1.
- Keyboard: arrows pan, plus and minus zoom, Enter selects, Escape closes, and the hidden site list reaches every site of the selected year.
- Refresh restores the selected site, the year, the view and the open panel.
- Escape closes every sheet and dialog. Focus returns to the control that opened it.

**Motion.** With reduced motion on, every movement is instant and every state keeps its text. With it off, the timings match FRONTEND_SPEC section 6.1.

**Layout.** No horizontal scrolling at 390px. Every phone touch target is at least 44px. The desktop shell shows three columns, and the medium breakpoint shows the narrower layout.

**Accessibility.** Contrast meets FRONTEND_SPEC section 9. Every status has a word. Focus is always visible. The page works at 200% zoom. The end-to-end tests include an axe scan on every route, with no violations.

**Security.** The build output is searched for every key prefix, with no match. Headers match APP_BLUEPRINT section 9.

**Performance.** Measured against APP_BLUEPRINT section 11 with Lighthouse on a mid-range phone profile.

**PWA.** The manifest is valid. The service worker installs and the shell loads offline.

**Live proof.** On the live URL, record the time, the URL and the response for each check:
- the map loads with the headline and freshness line;
- a site's series renders;
- a question is answered with its periods, and an unanswerable one is declined;
- a test report is submitted through the confirmation step, appears in the Supabase reports table as a resident report, and can be hidden by signed-in staff, after which its photo is deleted and it no longer appears on the map.

## 4. Deployment

- **Host:** Deployxa, free plan (approved). Verify the plan's limits before the first deploy and record them.
- **Environment:** `GROQ_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_ORIGIN`. Set in Deployxa's environment settings. Never committed.
- **Build output check:** search for each key's prefix. Stop on any match.
- **Public URL:** required for the submission. Test it on a phone on mobile data and on a desktop browser.
- **Attribution:** confirm the OpenFreeMap and OpenStreetMap attribution appears on the live map at every size.

## 5. Submission (GenHacks)

These details come from the GenHacks rules and the project brief. Check the Devpost page for any change before submitting.

- **Track:** Healthcare & Environmental.
- **Project page:** the name (Soot), what it does, how it was built, and the tools used.
- **Demo video:** up to three minutes, on YouTube or Vimeo, with embedding turned on. It must show the project working: the map, a site's yearly trend, a question answered with its periods, and a report submitted and then hidden by staff.
- **Code link:** a public repository: https://github.com/dr4ken-soul/Soot.
- **Team:** every team member added on Devpost.
- **Deadline:** 26 December 2026 at 5:00pm EST, which is 11:00pm on 26 December in Lagos.
- **Start date:** the project must start after the hackathon begins on 1 November 2026. This project is new work started in December 2026.

## 6. Launch checklist

- [ ] Live URL works on a phone and on a desktop.
- [ ] Attribution is visible at every size.
- [ ] No key appears in the client bundle.
- [ ] The demo video covers the four points in section 5.
- [ ] Demo data is labelled wherever it is not a real figure.
- [ ] The repository https://github.com/dr4ken-soul/Soot is public, with a README that matches the approved copy.
- [ ] The Devpost project page is complete, with the track selected.
- [ ] Mockups are on the method page, with captions and attribution.

## 7. Blockers to report, not work around

- `assets/soot-icon.png` missing from `main` of https://github.com/dr4ken-soul/Soot: stop and report; do not substitute a mark.
- A Groq or Supabase limit reached: report the limit and when it resets.
- Confirmation or reset emails do not send through the owner's Gmail SMTP: stop and report the SMTP error; do not switch to another sender or skip confirmation.
- The photo cannot be removed from Supabase Storage when a report is hidden: the report stays published, the failure is reported, and no retention period is assumed.
- OpenFreeMap tiles unavailable: the outline fallback applies; report the outage.
- The device model unavailable under its recorded licence: choose another model with a checked licence, and record the change.
- The dataset release identifier, file names or units differ from the expected release: stop and report.
