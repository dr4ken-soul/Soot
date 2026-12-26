# Soot status

Verified on 2026-12-25 against the production deployment https://soot-gules.vercel.app.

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
| Supabase `reports` and `staff_members` tables | present, permission denied to anon (RLS on, no policies) |
| Security headers | CSP, HSTS, nosniff, Referrer-Policy present |
| `lang="en-GB"`, no em dashes in interface copy | passes |
| No API key in `.next/static` | passes |

## Pending

| Item | Blocker |
| --- | --- |
| `POST /api/report` end to end | Supabase Storage bucket `report-photos` does not exist yet in project `Soot`. Create it (private) and the flow completes. |
| Staff hide flow | Needs the bucket and a staff account row in `staff_members` |
| Device mockups on the Method page | Blender scene not rendered yet; the caption-only figure slot is what the spec allows until captures exist |
| Phone and desktop visual check | Not done in a real browser at both breakpoints |
| Demo video, Devpost page | Owner side |
