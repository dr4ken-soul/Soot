# Soot status

Verified on 2026-12-26 against the production deployment https://soot-gules.vercel.app.

## Verified

| Check | Result |
| --- | --- |
| `npm run build` | passes |
| `npx tsc --noEmit` | passes |
| `npm test` | 21 of 21 |
| `/`, `/method`, `/report`, `/staff`, `/reset-password`, `/api/sites?year=2024`, `/api/sites/[id]` | 200 |
| `/site/[id]` | 200 for a known site, 404 with the not-found copy for an unknown id |
| `/fallback/outline.json` | 200, 177 Natural Earth country features, 251 KB |
| `POST /api/ask` | 200 with `status: answered` using `qwen/qwen3.8-27b` |
| `GET /api/staff/me` signed out | `{ signedIn: false, staff: false }` |
| `GET /api/staff/hide` signed out | 401 |
| `POST /api/report` without a photo | 400 `missing_photo` |
| Supabase `reports`, `staff_members`, `report-photos` bucket | all present, anon denied (RLS on, no policies) |
| Device mockups on `/method` | PNG and WebP served, 200 |
| Security headers | CSP, HSTS, nosniff, Referrer-Policy present |
| `lang="en-GB"`, no em dashes in interface copy | passes |
| No API key in `.next/static` | passes |

## Pending

| Item | Blocker |
| --- | --- |
| `POST /api/report` end to end | Supabase `service_role` has no INSERT on `public.reports` yet: run the grant statements at the bottom of `supabase/schema.sql` |
| Staff hide flow | Needs the report flow working plus a staff row in `staff_members` |
| Phone and desktop visual check | Not yet done in a real browser at both breakpoints |
| Demo video, Devpost page | Owner side |
