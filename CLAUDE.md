# CLAUDE.md: Soot

> **Status: approved at Gate 9, not authorised for build.** The owner has approved FRONTEND_SPEC.md, APP_BLUEPRINT.md, DEVICE_MOCKUP_GUIDE.md, CLAUDE.md and BUILD_GUIDE.md. Do not write application code, install packages, create accounts, connect services, produce mockups or deploy until the owner gives explicit authorisation. Approved planning decisions are not build authorisation.

## 0. Complete implementation rule

This is a command, not advice. Any agent reading this file must follow it.

When the owner says "build completely", implement everything from beginning to end: every requested feature, function, integration, configuration and deployment. Live integrations are required, not local-only or mock versions.

Nothing may be skipped, postponed or left unfinished. Run all possible tests, verify functionality and fix every issue found.

The only acceptable remaining steps are `.env` credentials or secrets that require the owner's input, and final live testing or confirmation that requires the owner's participation.

Never claim a task is complete while any implementation remains unfinished. If genuinely blocked, explain the blocker and exactly what is needed.

## 1. What Soot is

Soot shows where gas is burned, using the published Earth Observation Group VIIRS Nightfire summaries (2012 to 2025). Readers explore a map, read a site's yearly series, see monthly figures for the world and five countries, ask plain-language questions that the published figures can answer, and submit photo reports labelled as resident reports.

Primary audience: journalists and advocacy or research staff. Secondary: residents near flare sites.

## 2. Read these before touching anything

| File | What it settles |
|---|---|
| `FRONTEND_SPEC.md` | Tokens, layout, screens, motion, states, copy, accessibility, acceptance criteria, decision ledger |
| `APP_BLUEPRINT.md` | Routes, data pipeline, API contracts, integrations, errors, offline behaviour, security, dependencies |
| `DEVICE_MOCKUP_GUIDE.md` | Tools, capture sizes, Blender production steps, export, placement, quality checks, attribution |
| `BUILD_GUIDE.md` | Build sequence, test matrix, deployment, submission |
| `CLAUDE.md` | This file: rules for agents |

If any document conflicts with a decision in `FRONTEND_SPEC.md` section 14, the decision wins. Ask the owner before resolving any other conflict.

## 3. Repository and assets

**Repository:** https://github.com/dr4ken-soul/Soot, branch `main`. The owner provided this location. The package manager is npm, approved by the owner. The Next.js version is pinned at install. Until the build is authorised, write only to the outputs folder.

**Current state:** the repository contains only the `assets` folder. It has no application code yet.

| File | What it is | Use |
|---|---|---|
| `assets/soot-icon.png` | The owner's Soot symbol. A PNG, 1254 by 1254 pixels, opaque, with a warm off-white background, a near-black symbol and an orange flame. | The master for the header logo, the favicon and the PWA icons. Use it as supplied. Generate the served sizes at build (APP_BLUEPRINT section 4.1). Never serve this file to the browser. |

- Show the symbol alone, with no wordmark or text beside it.
- Do not redraw, trace, recolour or generate a mark, and do not add anything to the file.
- The colours in the file belong to the mark: about `#0F0F0E` for the symbol, `#F96A1E` for the flame and `#F6F2E9` for the background. They are not UI tokens.

Do not assume a path, a drive or a machine.

## 4. No-substitution rule

This is a command, not advice. Any agent reading this file must follow it.

Anything chosen in the approved decisions is used as chosen. There is no alternative, fallback or simplified version unless the owner approves one.

- MapLibre GL JS draws the map. A static image or a CSS approximation is not a substitute.
- OpenFreeMap vector tiles are the basemap. The outline fallback applies only when the tiles fail (APP_BLUEPRINT section 8.4).
- Blender renders of real captures are the device mockups. A generated image, a hand-drawn device or a screenshot of another app is not a substitute.
- Groq `qwen/qwen3.8-27b` handles photo classification and Ask answers. Do not swap in another model without owner approval.
- If a service hits a limit (rate limit, timeout, quota or API error), retry with back-off as specified, then report the blocker. Do not downgrade a feature to reach a passing state.
- Scoping a feature out is the owner's decision alone. Ask; do not decide by omission.

## 5. Data and licence rules

- The flare data is CC BY-NC 4.0: non-commercial, attributed. The product has no advertising, no paid tier and no sale of data. Attribution appears on the map and in the footer.
- Use only the published summaries. Do not attempt to access the underlying satellite detections.
- Figures are estimates from satellite detections. Do not describe them as measurements at a site, and do not state who is responsible for a flare.
- Record the release identifier with every figure shown.

## 6. Question-panel rules (delegated by the owner)

- Answers are built only from the figures in the table supplied for the question.
- Every answer lists the periods it covers (a year, or a year and month for the world and countries). Every cited period must exist in that table.
- A question the figures cannot answer returns the cannot-answer response. Never estimate, interpolate, extrapolate or guess a figure.
- Every answer is shown with its question.

## 7. Photo and privacy rules

- Photos are sent only to Groq (classification) and Supabase (storage). The application never logs photos, notes, questions or coordinates.
- Photos are kept only while the report is published. When staff hide a report, its photo is deleted from the private Supabase Storage bucket first, and only then is the report marked hidden (delegated by the owner). If the deletion fails, the report stays published and the failure is reported; do not assume a retention period.
- Groq Zero Data Retention is on for the owner's account (confirmed by the owner).
- Accounts use Supabase Auth with email and password. The application never stores or logs a password, and passes it only to Supabase.
- Readers never sign in. Anyone can create an account, but only a user ID listed in `staff_members` can see report data on `/staff` or hide a report. Hiding checks that row on the server before any change is made.
- The interface asks residents to leave out people and homes (approved copy). Do not add facial recognition or identity matching.
- Drafts are not written to local storage. Refreshing clears an unsent draft.

## 8. Secrets

- API keys live in `.env.local` locally and in Deployxa's environment settings live. Never place a key in a client component, a bundle, a log, a commit or a document.
- Before every deployment, search the build output for each key's prefix. A match stops the deployment.
- `.env*` files are git-ignored. Only `.env.example`, which contains variable names and no values, is committed.

## 9. Design rules

- Use token classes from FRONTEND_SPEC section 4 (`bg-ground`, `text-rail-ink`, `font-mono`). Never write a hex value in component markup.
- Every number uses the monospace face with tabular figures.
- Every movement obeys reduced motion with the same end state (FRONTEND_SPEC section 6.2).
- Status is never conveyed by colour alone. Each state carries a word.
- Icons are hand-authored inline SVG, one family, 2px stroke. No emoji, typed Unicode symbols or icon package, unless the owner approves one.
- The logo is `assets/soot-icon.png`, used as supplied (section 3). Do not draw, trace, recolour or generate a mark.
- No background imagery. The map is the only visual, apart from the device mockups on the method page and citizen photos inside reports.

## 10. Mockup rules

- Mockups show the real built app. Captures are taken from the production build with real data (DEVICE_MOCKUP_GUIDE section 4).
- Produce mockups in Blender 5.2 LTS, by hand, following DEVICE_MOCKUP_GUIDE section 5. The builder keeps control of every file.
- Use only the unbranded device model recorded in the attribution file, or another model whose licence has been checked and recorded.
- Do not use Apple artwork or any device with a manufacturer's mark.
- Do not use the Blender MCP server. Do not run code inside Blender that the owner has not seen.
- Record every third-party asset in `design/mockups/ATTRIBUTION.md`.

## 11. Writing style for every output

Applies to interface copy, code comments, documents and replies.

- British English throughout.
- No em dashes anywhere.
- Periods and commas only where needed.
- Interface copy uses the approved wording in FRONTEND_SPEC section 10 exactly.

## 12. Honesty rules

- Do not invent metrics, customers, testimonials, benchmark results, transaction hashes or screenshots.
- Do not present a check as complete unless it has actually been run and its result recorded.
- Label assumptions and unresolved items. Do not hide them.
- Do not write any claim about the product's name in any file, including claims about its uniqueness or availability.
