# Soot status

Audited line by line against FRONTEND_SPEC.md, APP_BLUEPRINT.md, DEVICE_MOCKUP_GUIDE.md, BUILD_GUIDE.md
and CLAUDE.md, then re-checked. Local verification date: 26 December 2026.

## Verified locally

| Check | Result |
| --- | --- |
| `npm run ingest` | 27,229 sites, 381,206 annual rows, 996 monthly rows, 0 dropped, 2012 to 2025, totals matched against `annual_global.csv` |
| `npx tsc --noEmit` | passes |
| `npm run build` | passes, proxy compiled |
| `npm test` | 27 of 27 |
| `npm run e2e` | Playwright at 390px and desktop, including an axe scan of every route, with no violations |
| Logo | `/icons/soot-icon-192.png` at 40 by 40, symbol alone, no wordmark, asserted in the suite |
| Map pin in the report flow | tapping the map places the location on desktop, asserted |
| Sheets | Escape closes, an outside tap closes, focus moves in and returns, asserted at 390px |
| Account dialog, gate G1 | the two-choice dialog shows and Escape returns to the two choices with focus on the opener, asserted against a build with placeholder public keys |
| Security headers | CSP, HSTS, nosniff, Referrer-Policy asserted |
| `X-Robots-Tag` on `/staff` | `noindex, nofollow` asserted |
| Basemap fallback | exercised, because the test network blocks `tiles.openfreemap.org`: the outline draws, the notice shows and the attribution stays visible |
| `lang="en-GB"`, no em dash in interface copy | asserted on every route |
| Manifest and service worker | asserted: both icon sizes, versioned cache, `/api/ask` and `/api/report` never cached |

## Fixed in this round

- The header logo was an orange square with the word Soot beside it. It is now the supplied symbol alone (FRONTEND_SPEC section 11, CLAUDE.md sections 3 and 9).
- `proxy.ts` was missing. It now refreshes the session cookie on the account routes and keeps the staff area out of search results (APP_BLUEPRINT section 4).
- `/auth/callback` could not read the request cookies, so the PKCE exchange failed and no confirmation or reset link could complete. It now reads them and also accepts `token_hash` with `type`.
- Tapping a flare point on a phone showed nothing. It now opens `/site/[id]` (FRONTEND_SPEC section 3.2).
- The report flow had no map pin. The reader now taps the map to place the location on desktop; on phones the sheet covers the map, so the hint says to close the sheet first.
- The Ask panel could not answer its own approved placeholder question. The figures table now carries the largest sites of each year in scope, ranked, within the row cap.
- Both shells mounted at once, so two MapLibre maps were created on every load. One shell now mounts.
- The headline fade used a keyframe that did not exist. The keyframes are defined, and the first-visit flare reveal now fades and scales the points, staggered across 400ms, skipped under reduced motion.
- `/api/staff/me` returned 500 when Supabase was unconfigured, and the staff page threw. Both now report the state instead.
- The report photo input had no label, an axe violation on `/report`.
- `classification` was `jsonb` in the schema but a word from the API. It is now `text` with a check constraint, with a migration for an existing table, and the schema registers the private bucket.
- The keep-alive workflow ran weekly; the blueprint says daily.
- Sheets and dialogs now trap or move focus, close on Escape and return focus to the opener. An outside tap closes a phone sheet.
- The offline banner carries the cloud-off icon and the timeout state carries the clock icon.
- The chart shows the selected year's figure beside its marker and no longer stretches its circles.
- Site detail shows the country name, not the ISO code, and the release identifier with its figures.
- The method page was missing the M2 mockup; the captions now state the capture month and the device source.
- `.gitignore` cancelled its own `!.env.example`; the README pointed at `.env` and claimed the schema created the bucket.
- End-to-end tests did not exist, although Playwright and axe were dependencies. There are now 42 tests across five suites.

## Open, and the owner's call

| Item | Detail |
| --- | --- |
| Host | The live deployment is Vercel. The approved host in APP_BLUEPRINT section 7.4 and BUILD_GUIDE section 4 is Deployxa. Confirm the change or move the deployment. |
| Device model | DEVICE_MOCKUP_GUIDE section 3 chose the vinish.dev model under CC BY 4.0. That host is not reachable from the build network, so the mockups use a device blockout built for this project, recorded in `design/mockups/ATTRIBUTION.md`. No third-party model is used and no manufacturer mark appears. |
| Render samples | The renders used 16 Cycles samples; section 5.6 asks for 128. Re-rendering needs Blender, which is not installed on the build machine. |
| Site names | The published site table has no name column, so a site is labelled `Flare site <flare_id>` with its country name beside it. |
| Hidden site list | It holds all 27,229 sites of the year, as approved. That is 27,229 tab stops, and an axe scan of the map page takes about three and a half minutes. A bypass link now precedes it. A search field inside the list would cut the cost, but it changes approved interaction. |
| `/api/report` status code | A first submission answers 201 and a repeat within 60 seconds answers 200. The blueprint names 200 for the repeat only. |

## Pending, needs the owner

| Item | Blocker |
| --- | --- |
| `POST /api/report` end to end | Needs the Supabase keys and `supabase/schema.sql` run, including the `service_role` grants at the bottom |
| Staff hide flow, gates G2 to G10 | Needs the report flow working, custom SMTP, and a row in `staff_members` |
| Live acceptance pass | Needs the keys in the host's environment settings and a run against the live URL |
| Demo video, Devpost page | Owner side |
