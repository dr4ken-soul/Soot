# Soot: Frontend Specification

**Status:** Approved at Gate 9 (revision 2). Items marked **approved** were chosen in the gates. Items marked **delegated** were chosen by the builder under the owner's delegation and are recorded in section 14. Items marked **verify at build** must be checked against the current primary source when the build starts.

## 0. Complete implementation rule

This is a command, not advice. Any agent reading this file must follow it.

When the owner says "build completely", implement everything from beginning to end: every requested feature, function, integration, configuration and deployment. Live integrations are required, not local-only or mock versions.

Nothing may be skipped, postponed or left unfinished. Run all possible tests, verify functionality and fix every issue found.

The only acceptable remaining steps are (1) `.env` credentials or secrets that require the owner's input, and (2) final live testing or confirmation that requires the owner's participation.

Never claim a task is complete while any implementation remains unfinished. If genuinely blocked, explain the blocker and exactly what is needed.

**Definition of done:** everything requested is fully built, integrated both locally and live, configured and verified, with nothing outstanding except the two permitted steps above.

## 1. Product summary

Soot shows where gas is burned. It draws published satellite estimates of flaring on a map, lets a reader select a site to see its yearly series, shows monthly figures for the world and five countries, answers plain-language questions from those figures, and accepts photo reports from residents. Reports are labelled as resident reports and are published immediately, with staff able to hide them.

| Item | Decision | Status |
|---|---|---|
| Primary audience | Journalists; advocacy and research staff | approved |
| Secondary audience | Residents near flare sites (reporting) | approved |
| Primary task | Explore flaring sites on the map | approved |
| Success measure | A reader grasps a site's trend in one view | approved |
| Product type | Responsive web app, installable as a PWA | approved |
| Devices | Desktop first; phones from 390px | approved |
| Primary input | Mouse and keyboard on desktop; touch on phones | approved |
| Browsers | Current versions only | approved |
| Accessibility | WCAG 2.2 AA; AAA text contrast | approved |
| Landing page | None. The map is the front door. | approved |
| Licence posture | Non-commercial; no advertising; no paid tier | delegated |

## 2. Identity and direction

- **Identity line:** a field record of burning.
- **Direction:** Direction 1, stage and rail. The map is the stage. A reading rail beside it shows the selected site's yearly series. The rail redraws when a new site is selected.
- **Focal point:** the yearly series of the selected site.
- **Interaction signature:** selecting a site draws its series in the rail.
- **Imagery:** none, apart from the device mockups on the method page (section 5.5) and the photographs inside citizen reports.
- **Dials:** DESIGN_VARIANCE 5, MOTION_INTENSITY 4, VISUAL_DENSITY 6.

What the dials mean in practice:

- **DESIGN_VARIANCE 5:** the map stage and the reading rail break the default grid, but navigation, forms and the method page stay conventional so the reader is never lost.
- **MOTION_INTENSITY 4:** several movements carry meaning (selection, map focus, the first-visit reveal). Every movement has a reduced-motion equivalent in section 8.
- **VISUAL_DENSITY 6:** data is dense enough for analysis, with generous spacing around each figure so a single number can be read at a glance.

## 3. Layout

### 3.1 Desktop (1024px and above)

```
+-----------+-------------------------------------------+---------------------+
| SIDE NAV  |  MAP STAGE                                |  RIGHT COLUMN       |
| [logo]    |  [headline strip]                         |  Site detail        |
| Map       |                                           |  or Ask panel       |
| Ask       |        ● ● ●  flare points                |  or Report flow     |
| Report    |                                           |                     |
| Method    |  [zoom in] [zoom out] [reset]             |                     |
+-----------+-------------------------------------------+---------------------+
```

- Shell: `grid h-dvh grid-cols-[224px_minmax(0,1fr)_360px] bg-ground text-ink-dark overflow-hidden`
- Side navigation: `z-10 flex h-full flex-col gap-1 border-r border-line-dark bg-ground p-4`
- Map stage: `relative h-full min-w-0`
- Right column: `z-10 flex h-full flex-col overflow-y-auto border-l border-line-light bg-rail text-rail-ink`

The right column shows one panel at a time: site detail by default, the Ask panel when Ask is selected, or the report flow when Report is selected (approved). This keeps the panels beside the map, as decided at Gate 3, and stops two panels competing for the same space.

Medium widths (768px to 1023px): side navigation collapses to icons with text labels in accessible tooltips. The right column narrows to 320px. The grid becomes `grid-cols-[72px_minmax(0,1fr)_320px]`.

### 3.2 Phone (below 768px, minimum 390px)

```
+------------------------------------+
| [logo]                       [menu]|  top bar, 56px
|------------------------------------|
|                                    |
|            MAP (full screen)       |
|   [headline strip, collapsed]      |
|                                    |
|  [+] [-] [reset]                   |
|------------------------------------|
| Ask panel: bottom sheet when open  |
+------------------------------------+
```

- Top bar: `fixed inset-x-0 top-0 z-10 flex h-14 items-center justify-between bg-ground px-4 pt-[env(safe-area-inset-top)] text-ink-dark`
- Menu button: `inline-flex h-11 w-11 items-center justify-center rounded-sm border border-line-dark`
- Menu sheet (approved: opened from the top button): `fixed inset-x-0 top-0 z-20 bg-rail p-6 text-rail-ink shadow-[0_8px_24px_rgba(0,0,0,0.18)]`
- Site detail opens as a full page at `/site/[id]` (approved).
- Ask panel opens as a bottom sheet (approved): `fixed inset-x-0 bottom-0 z-20 max-h-[70dvh] overflow-y-auto rounded-t-sm bg-rail p-4 pb-[env(safe-area-inset-bottom)] text-rail-ink shadow-[0_8px_24px_rgba(0,0,0,0.18)]`
- Report flow opens as a step sheet (approved): same pattern as the Ask sheet.

## 4. Design tokens

### 4.1 Colour

Exact hex values are approved. Contrast is verified during testing against the rule in section 9.

| Token | Value | Use |
|---|---|---|
| `--color-ground` | `#0E1110` | Map ground, side navigation, top bar, page background on dark |
| `--color-ground-raised` | `#161A18` | Raised controls on the dark side |
| `--color-rail` | `#F3F1EA` | Reading rail, sheets, method page |
| `--color-rail-ink` | `#1A1D1B` | Body text on light surfaces |
| `--color-rail-muted` | `#5C625E` | Captions and helper text on light surfaces |
| `--color-ink-dark` | `#E8ECE9` | Text on dark surfaces |
| `--color-flare` | `#FF7A1A` | Flare points on the map; the report submit button |
| `--color-line-dark` | `#2A302D` | Hairlines on dark surfaces |
| `--color-line-light` | `#D8D5CC` | Hairlines on light surfaces |
| `--color-focus` | `#7CC4FF` | Focus rings on both surfaces |
| `--color-warn` | `#D9A441` | Offline banner background (with text) |

Rules:

- Status is never conveyed by colour alone. Every state carries a word (section 7).
- `--color-flare` is reserved for flare points and the single primary action in the report flow.
- The logo file keeps its own colours (a near-black symbol and an orange flame). They belong to the mark, not to the UI tokens.
- Components reference the token classes (`bg-ground`, `text-rail-ink`). No hex value appears in component markup.

### 4.2 Typography (Option A, approved)

| Token | Family | Source | Use |
|---|---|---|---|
| `--font-display` | Newsreader (serif) | Self-hosted via `next/font` | Headlines, page titles, method headings |
| `--font-body` | Inter (sans) | Self-hosted via `next/font` | Body text, labels, controls, captions |
| `--font-mono` | IBM Plex Mono | Self-hosted via `next/font` | Every number, date, axis label and table cell |

Font licences are SIL Open Font Licence. **Verify at build:** the current package versions and their licence files.

Type scale (approved):

| Role | Size / line height | Weight | Class |
|---|---|---|---|
| Display | 40px / 48px | 400 | `font-display text-[40px] leading-[48px]` |
| Heading | 28px / 34px | 400 | `font-display text-[28px] leading-[34px]` |
| Subhead | 20px / 28px | 500 | `font-body text-[20px] leading-7 font-medium` |
| Body | 16px / 24px | 400 | `font-body text-base leading-6` |
| Label | 14px / 20px | 500 | `font-body text-sm leading-5 font-medium` |
| Caption | 12px / 16px | 400 | `font-body text-xs leading-4` |
| Figure | 14px / 20px | 400 | `font-mono text-sm leading-5 tabular-nums` |

`tabular-nums` is required on every figure so that columns of numbers align.

### 4.3 Shape, spacing, layering

- Corner radius: 4px (`rounded-sm`). Hairline borders are 1px.
- Shadows are used only on sheets and dialogs: `shadow-[0_8px_24px_rgba(0,0,0,0.18)]`.
- Spacing: an 8px base. Tailwind `2` = 8px, `3` = 12px, `4` = 16px, `6` = 24px, `8` = 32px, `16` = 64px.
- Touch targets: at least 44 by 44px on phones.
- Layering: map `z-0`; side navigation, top bar and reading rail `z-10`; sheets and the Ask panel `z-20`; confirmation dialogs `z-30`; status messages `z-40`.

### 4.4 Tailwind theme (Tailwind v4)

`app/globals.css`:

```css
@import "tailwindcss";

@theme {
  --color-ground: #0E1110;
  --color-ground-raised: #161A18;
  --color-rail: #F3F1EA;
  --color-rail-ink: #1A1D1B;
  --color-rail-muted: #5C625E;
  --color-ink-dark: #E8ECE9;
  --color-flare: #FF7A1A;
  --color-line-dark: #2A302D;
  --color-line-light: #D8D5CC;
  --color-focus: #7CC4FF;
  --color-warn: #D9A441;
  --font-display: var(--font-newsreader), Georgia, serif;
  --font-body: var(--font-inter), system-ui, sans-serif;
  --font-mono: var(--font-plex-mono), ui-monospace, monospace;
}
```

The variables `--font-newsreader`, `--font-inter` and `--font-plex-mono` are set by `next/font` in the root layout, so the stacks always resolve to the self-hosted faces.

### 4.5 Focus, motion and reduced-motion tokens

```css
@layer base {
  :focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.001ms !important;
    transition-duration: 0.001ms !important;
    scroll-behavior: auto !important;
  }
}
```

The reduced-motion rule is the global fallback. Each component also uses `motion-reduce:` classes, so the behaviour is explicit where it matters.

## 5. Screens

### 5.1 Map (`/`)

The opening screen is map-led (approved).

**Structure, top to bottom on desktop:**

1. **Headline strip** (over the map, top-left): `absolute left-6 top-6 z-10 max-w-md rounded-sm bg-ground/85 p-4 text-ink-dark backdrop-blur-sm`
   - Headline: "Where gas is burned, month by month" (approved). `font-display text-[28px] leading-[34px]`
   - Supporting line: "Satellite estimates of flaring at sites worldwide, from 2012 to 2025." (approved). `font-body text-base leading-6 text-ink-dark/90 mt-2`
2. **Freshness line** (top margin of the map, right-aligned): "Data covers January 2012 to December 2025." (approved). `absolute right-6 top-6 font-mono text-xs text-ink-dark`
3. **Year selector** (top-right, below the freshness line): a native select from 2012 to 2025, defaulting to 2025. `absolute right-6 top-16 z-10 rounded-sm border border-line-dark bg-ground-raised px-3 py-2 font-mono text-sm text-ink-dark`. It sets the year for the site figures.
4. **Flare points** (the MapLibre circle layer, section 5.1.1).
5. **Zoom controls** (bottom-left, approved): a vertical group of three buttons.
   - Group: `absolute bottom-6 left-6 z-10 flex flex-col overflow-hidden rounded-sm border border-line-dark`
   - Each button: `flex h-11 w-11 items-center justify-center bg-ground-raised text-ink-dark hover:bg-ground focus-visible:z-10 border-b border-line-dark last:border-b-0`
   - Labels: "Zoom in", "Zoom out", "Reset view" (accessible names, visually icon-only)
6. **Attribution** (bottom-right, always visible; never hidden under UI): MapLibre's attribution control, with the custom text in section 5.6.

**Phone layout:** the headline strip is collapsed to a single line with a "More" disclosure, so the map stays the main surface. Zoom controls move to the bottom-left above the safe area: `bottom-[calc(1.5rem+env(safe-area-inset-bottom))]`.

#### 5.1.1 Map layer specification

- **Library:** MapLibre GL JS, open source, BSD-3-Clause (approved as the map library under delegation).
- **Basemap:** OpenFreeMap vector tiles, dark style (approved service under delegation). **Verify at build:** the current style URL for the dark style, and the attribution text served by the style.
- **Source:** GeoJSON built from `/api/sites?year` (APP_BLUEPRINT section 6.1), with a stable `id` on every feature.
- **Layer:** a `circle` layer.
  - Colour: `--color-flare` (`#FF7A1A`).
  - Radius: a data-driven `interpolate` on the logarithm of `volume`, between 4px at the lowest value and 16px at the highest. The scale is set at build from the full dataset's range, not per year, so sizes stay comparable across years.
  - Stroke: 1px `#0E1110` for contrast against the basemap.
  - Selected state: `feature-state` `selected: true` raises the radius by 2px and draws a 2px `#E8ECE9` stroke.
- **Clustering:** none. Each site is a point, so no site is hidden inside a cluster.
- **Camera:** starts at a world view (zoom 1.5) so every region is visible. Selecting a site moves the camera to it at zoom 5, over 600ms (section 6).
- **Cursor:** pointer over a flare point.

### 5.2 Site detail (`/site/[id]` and the right column on desktop)

**Structure:**

1. **Back control** (phones only): "Back to map" with a left arrow icon. `inline-flex h-11 items-center gap-2 px-4 font-body text-sm`
2. **Title:** the site name. `font-display text-[28px] leading-[34px] text-rail-ink`
3. **Location line:** country and coordinates, in mono. `font-mono text-xs text-rail-muted`
4. **Caption** (copy change, approved): "Estimated volume by year, from satellite detections." `font-body text-sm text-rail-muted`
5. **Yearly series chart:** an inline SVG line chart (section 5.2.1).
6. **Figures table** (section 5.2.2).
7. **Data note:** "Each figure shows its year. The unit is shown with each value." `font-body text-xs text-rail-muted`

#### 5.2.1 Chart

- Built as inline SVG in React, with no chart library, so the axis labels, the redraw and the reduced-motion behaviour stay under the project's control.
- Axes: x is year (2012 to 2025), y is volume. Labels in `font-mono text-xs`.
- Line: 2px, `--color-rail-ink`. Points: 4px circles at each year. The selected year shows a 6px marker with the figure beside it.
- Redraw: the path uses `stroke-dasharray` equal to its length; the dash offset animates from the full length to zero over 300ms (section 6).
- Missing years (empty state): the gap is drawn as a dashed segment, and the figures table reads "No figures for this year."
- Accessibility: the SVG has `role="img"` and an `aria-label` that states the site name, the date range and the peak year. The figures table below is the full text equivalent.

#### 5.2.2 Figures table

- Columns: Year, Volume (with unit).
- Each row: `grid grid-cols-[72px_1fr] items-baseline border-b border-line-light py-2`
- Numbers: `font-mono text-sm tabular-nums text-right`
- Header row: `font-body text-xs uppercase tracking-wide text-rail-muted`
- Empty year row (copy change, approved): "No figures for this year." `font-body text-sm text-rail-muted italic`

### 5.3 Ask panel (desktop right column; phone bottom sheet)

**Structure:**

1. **Title** (approved): "Ask about the data." `font-display text-[28px] leading-[34px]`
2. **Helper** (copy change, approved): "Answers use the published figures. Each answer shows the years and months it covers." `font-body text-sm text-rail-muted`
3. **Input:** a single-line text field, 300 characters maximum.
   - Class: `mt-4 w-full rounded-sm border border-line-light bg-rail px-3 py-3 font-body text-base text-rail-ink placeholder:text-rail-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-focus`
   - Placeholder (approved): "Which site flared most in a given year?"
   - Label: visible label "Your question" above the field, `font-body text-sm font-medium`.
4. **Submit:** "Ask" button. `mt-3 inline-flex h-11 items-center rounded-sm bg-rail-ink px-4 font-body text-base text-rail disabled:opacity-50`
5. **Answer list:** each question and answer pair, newest first.

**Answer block (one per question):**

- Question echo: the question text, `font-body text-sm font-medium text-rail-muted`
- Answer text: `font-body text-base leading-6 text-rail-ink mt-2`
- Periods cited: a row of year and month chips, `font-mono text-xs`, each chip `rounded-sm border border-line-light px-2 py-1`
- Status line: "Answered from the published figures." (for `answered`)

**Failure and waiting states (approved):**

| Status | Visible copy | Control |
|---|---|---|
| `pending` | "Checking the published figures." with a skeleton block (section 7) | Ask disabled |
| `cannot_answer` | "The published figures cannot answer this question." | Ask enabled |
| `timeout` (after 10 seconds, approved) | "This is taking longer than expected." | "Try again" button |
| `error` | "We could not answer right now. Try again." | "Try again" button |

**Stale answers (approved):** two answers may stack, each labelled with its own question.

**Answer scope (delegated):** answers are built only from the published figures. A question outside the figures receives `cannot_answer`. The panel never estimates, interpolates or extrapolates.

### 5.4 Report flow (desktop right column; phone step sheet)

**Structure and copy (approved):**

1. **Title:** "Report a flare." `font-display text-[28px] leading-[34px]`
2. **Step indicator:** "Step 1 of 2" then "Step 2 of 2". `font-mono text-xs`
3. **Step 1:** "Add a photo of the flare. Please leave out people and homes." (approved)
   - Photo picker: a button "Choose photo" that opens the device file picker, accepting `image/jpeg` and `image/png` only.
   - Preview: the chosen photo, `max-h-64 w-full object-cover rounded-sm`.
   - Limits shown in helper text: "JPEG or PNG, up to 8 MB."
4. **Step 2:** "Confirm the location. Your report appears on the map as a resident report." (approved)
   - Location: the map pin, dropped where the reader taps. Latitude and longitude are shown in mono.
   - Optional note: up to 280 characters.
5. **Submit:** "Send report" (approved). Disabled while sending.
   - Class: `inline-flex h-11 w-full items-center justify-center rounded-sm bg-flare px-4 font-body text-base font-medium text-ground disabled:opacity-50`

**Confirmation dialog (approved, Gate 4):** before sending, a dialog repeats the location and the photo thumbnail and asks the reader to confirm.

- Overlay: `fixed inset-0 z-30 flex items-center justify-center bg-ground/70 p-4`
- Panel: `w-full max-w-md rounded-sm bg-rail p-6 text-rail-ink shadow-[0_8px_24px_rgba(0,0,0,0.18)]`
- Buttons: "Send report" (primary, flare) and "Cancel" (secondary, outline).
- Focus moves to the dialog heading on open, and returns to "Send report" on cancel.

**Outcomes (approved copy):**

| Outcome | Copy | Visible state |
|---|---|---|
| Success | "Report published. Staff can hide it if it needs review." | Word and check icon |
| Failure | "We could not send your report. Your photo is still here. Try again." | Word and alert icon; photo kept in the form |
| Offline | "You are offline. You can still read saved figures. Reports need a connection." | Offline banner; send disabled |

### 5.5 Method (`/method`)

Single essay column (approved: premium option), with a before, process and outcome diagram of the data pipeline (approved: recipe 4).

- Column: `mx-auto w-full max-w-prose px-6 py-16 bg-rail text-rail-ink`
- Page title: "Method." `font-display text-[40px] leading-[48px]`
- Section headings: `font-display text-[28px] leading-[34px] mt-12 mb-4`
- Body: `font-body text-base leading-7 text-rail-ink mt-4`

**Sections, approved copy:**

1. **Where the figures come from:** "The figures come from the Earth Observation Group at the Payne Institute for Public Policy, Colorado School of Mines. They use VIIRS Nightfire, a satellite instrument that detects heat from flares."
2. **What the figures are:** "Estimates of flared volume, published as annual and monthly summaries." (copy change, approved)
3. **What the figures are not:** "They are not measurements taken at the site, and they do not show who is responsible for a flare."
4. **How often they update:** "The dataset covers 2012 to 2025. Newer figures appear only when a new release is published." (copy change, approved)
5. **Photo reports:** "Resident reports are published as submitted and are labelled as resident reports. Staff can hide any report. Photos are kept only while the report is published."

**Pipeline diagram (recipe 4):** three stages in a single horizontal row on desktop, stacked on phones.

- Stage 1, "Before": satellite detections of heat from flares.
- Stage 2, "Process": annual estimates of flared volume per site, and monthly estimates for the world and five countries. (copy change, approved)
- Stage 3, "Outcome": published annual and monthly summaries, read by this app.
- Drawn as inline SVG with a single 1.5px stroke in `--color-rail-ink` and labels in `font-mono text-xs`. No decorative fills.

**Device mockups (delegated: premium option):** a figure with three captures of the live app, one phone and one laptop. The mockup method is in DEVICE_MOCKUP_GUIDE.md. Until the app exists, the figure slot holds the caption "Screens captured from the live app." and no image. Mockups are never generated or drawn by hand.

### 5.6 Footer (every page)

Approved: a plain link footer with attribution and licence, plus a closing report prompt.

- Container: `border-t border-line-light bg-rail px-6 py-10 text-rail-muted`
- Source line (approved): "Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines. VIIRS Nightfire, 2012 to 2025."
- Licence line (approved): "Licence: CC BY-NC 4.0. Non-commercial, with no advertising and no paid tier."
- Basemap attribution (approved): "OpenFreeMap © OpenMapTiles Data from OpenStreetMap."
- Closing prompt (approved): "Saw a flare? Report it." as a link to `/report`, `font-body text-base text-rail-ink underline underline-offset-4`.
- Footer links: Method, Licence (anchor `#licence` on the licence line in this footer), Staff (`/staff`, for staff and anyone who creates an account; approved 23 December 2026).

### 5.7 Side navigation (desktop) and menu sheet (phone)

**Items (approved labels):** Map, Ask, Report, Method.

- Each item: `flex h-11 items-center gap-3 rounded-sm px-3 font-body text-sm text-ink-dark hover:bg-ground-raised focus-visible:ring-2 focus-visible:ring-focus`
- Current item: `bg-ground-raised text-ink-dark` plus `aria-current="page"`.
- Icons: hand-authored inline SVG, 24px, 2px stroke, one family (approved).
- The Ask and Report items set the right column panel; they do not change the route on desktop.

### 5.8 Account and staff page (`/staff`)

Anyone can create an account. A signed-out visitor who opens this page sees no report data. Instead, a dialog asks whether they are new, with two choices: create an account, or sign in. Both use email and password. Email confirmation is required before the first sign-in. Only accounts the owner has marked as staff see the report list and the hide action. Any other signed-in account sees the staff refusal message below and no report data.

- Dialog copy (approved):
  - Title: "Sign in to the staff area".
  - Helper: "Are you new here, or do you already have an account?"
  - Choice one: "I'm new: create account".
  - Choice two: "I have an account: sign in".
- Create account: fields "Email" and "Password (at least 8 characters)". Button "Create account". After sending: "Check your email to confirm your account. Tap the link in the email, then come back here." Below it, the same "Send a new link" action appears, with the 60-second gap.
- Sign in: fields "Email" and "Password". Button "Sign in". Links "Forgot password?" and, after an unconfirmed attempt, "Send a new link". Wrong details: "Email or password is not right."
- Unconfirmed account: "Confirm your email first. We can send another link."
- Resend (on the sign-up confirmation and the sign-in form): button "Send a new link". After sending: "A new link is on its way." Until 60 seconds have passed, the button is disabled and reads "You can request another link in N seconds.", where N counts down.
- Forgot password: "Send reset link". After sending: "If an account exists for this email, a reset link is on its way."
- Reset page (`/reset-password`): "Set a new password" with the button "Save new password". Expired link: "This link has expired. Request a new one."
- Signed in without staff access: "Your account does not have staff access."

The signed-in staff page lists reports, newest first, with the photo thumbnail, coordinates, classification, time and state. Each published report has one action, "Hide report", which opens a confirmation dialog in the pattern of section 5.4.

**Account gates (added 22 December 2026).** Each gate must pass before the account flow is called complete:

- G1. A signed-out visitor opening `/staff` sees the two-choice dialog. Escape closes it and returns focus to the control that opened it.
- G2. Creating an account with a valid email and a password of at least 8 characters shows the check-your-email message, with the "Send a new link" action below it. The account cannot reach `/staff` until the link is tapped.
- G3. An unconfirmed account that signs in is refused, shows "Confirm your email first", and can request a new link.
- G4. A second link to the same address is refused within 60 seconds, with the countdown shown. After 60 seconds it is sent. There is no limit on the number of links over time.
- G5. A wrong password shows the inline message without saying which field was wrong.
- G6. Forgot password sends a reset link. It opens `/reset-password`. An expired link shows its message and offers a new request.
- G7. A confirmed account without the staff flag sees "Your account does not have staff access.", and `/api/staff/hide` returns 403 for it.
- G8. A staff account sees the report list and can hide a report. Its photo is deleted.
- G9. A signed-out request to `/api/staff/hide` returns 401 and changes nothing.
- G10. A signed-in user cannot add themselves to `staff_members`, tested with row-level security.
- Confirmation copy (approved): "Hide this report? Its photo will be deleted."
- Outcome, success (approved): "Report hidden. Its photo has been deleted."
- Outcome, failure (approved): "We could not delete the photo. The report is still published. Try again."

A hidden report leaves the map at once. A failed photo deletion keeps the report published, so the state never splits.

## 6. Motion (MOTION_INTENSITY 4, approved)

Motion uses CSS transitions, transforms and SVG stroke animation. Every movement has a reduced-motion equivalent with the same end state (section 6.2).

### 6.1 Motion grammar

| Area | Trigger | Motion | Duration | Easing | Reason |
|---|---|---|---|---|---|
| First-visit flare reveal (approved) | First map load in a session | Flare points fade in and scale from 0.9 to 1, staggered across 400ms | 240ms per point, 400ms total | ease-out | Shows the map is alive on first load |
| Series redraw | Site selected | Chart line draws left to right | 300ms | ease-out | Connects the map selection to the rail |
| Map focus | Site selected | Camera moves to the site | 600ms | ease-in-out | Keeps the reader oriented on the map |
| Panel and sheet | Open or close | Slides from its edge | 200ms | ease-out | Shows where the panel came from |
| Headline strip | Map load | Fades in | 200ms | ease-out | Gives the headline a clear entrance |
| Skeleton | Loading | Opacity pulse | 1200ms loop | ease-in-out | Shows the content is loading, without a spinner |

Tailwind for panel slides: `transition-transform duration-200 ease-out motion-reduce:transition-none`.

Motion never delays information, controls or confirmed state. A panel is usable as soon as it is open.

### 6.2 Reduced motion (approved)

When reduced motion is set:

- The flare reveal is skipped. Points appear at their final state.
- The chart draws its final state at once.
- The map jumps to the selected site without animation.
- Panels appear and disappear without sliding.
- Skeletons become a static block with the text "Loading" beside them.
- Every state change keeps its text. No information depends on motion.

## 7. States (approved, extended)

| State | Where | Visible content | Icon | Recovery |
|---|---|---|---|---|
| Offline | Top of map; report flow | Offline banner: "You are offline. You can still read saved figures." Report: "Reports need a connection." | Cloud-off icon | Reports resume when the connection returns |
| Site with no data for a year | Site detail | "No figures for this year." | None (text only) | Choose another year |
| Report submitted | Report flow | "Report published. Staff can hide it if it needs review." | Check icon | None needed |
| Report failed | Report flow | "We could not send your report. Your photo is still here. Try again." | Alert icon | Try again |
| Question pending | Ask panel | "Checking the published figures." | Skeleton | Wait; or the retry offer after 10 seconds |
| Question cannot answer | Ask panel | "The published figures cannot answer this question." | None | Rephrase |
| Question timed out | Ask panel | "This is taking longer than expected." | Clock icon | Try again |
| Map tiles failed | Map | "The basemap could not load. Flare points are still shown." Outline fallback drawn. | Alert icon | Automatic retry when the connection returns |
| Application error | Any panel | "This part of the page could not load." | Alert icon | Reload the panel |

Loading (approved: skeleton, never a spinner): `animate-pulse rounded-sm bg-line-light` on light surfaces, `bg-line-dark` on dark surfaces.

## 8. Interaction contracts (approved at Gate 4)

### 8.1 Map

| Input | Response |
|---|---|
| Drag | Pans the map |
| Pinch (touch) | Zooms the map |
| Tap a flare point | Selects its site; the right column or phone page shows its detail |
| Mouse wheel (desktop) | Zooms the map; page scroll stays on the side navigation (approved) |
| Zoom in, zoom out, reset buttons | Zoom or reset the view |
| Arrow keys (map focused) | Pan the map (approved) |
| Plus and minus keys | Zoom in and out (approved) |
| Enter on a focused flare point or hidden list entry | Selects its site (approved) |
| Escape | Closes the active panel or sheet (approved) |

The map canvas takes focus with Tab. Focus order: side navigation, map canvas, hidden site list, zoom controls, right column. The hidden site list holds the sites of the selected year, sorted by name. It is visually hidden but focusable, and an entry selects its site in the same way as a flare point.

### 8.2 Sheets and dialogs

- On phones, an outside tap closes a sheet and keeps any draft (approved).
- Escape closes every sheet and dialog on every screen size.
- Focus moves into the sheet or dialog on open and returns to the control that opened it on close.
- A dialog traps focus while open.

### 8.3 Reports

- Sending always passes through the confirmation dialog (approved).
- The send button is disabled while the request is in flight (approved), so one click cannot send twice.
- The client attaches a request identifier to each send. The server returns the original result for a repeat within 60 seconds and submits nothing (APP_BLUEPRINT section 6.4).

### 8.4 Question panel

- The question is shown above its answer (approved).
- Two answers may stack, each labelled with its own question (approved).
- A retry is offered after 10 seconds of waiting (approved).
- Submitting an empty question is blocked, with the message "Enter a question first."

### 8.5 Refresh and return

The URL carries the selected site, the year, the view and the open panel. Refresh and return restore all four.

## 9. Accessibility

- **Standard:** WCAG 2.2 AA; AAA text contrast (approved).
- **Contrast rule:** body text on the rail reaches at least 7:1 (AAA). Secondary text on the rail reaches at least 4.5:1 (AA). Text on the dark ground reaches at least 7:1. Measured with the browser's contrast tooling during testing, not assumed.
- **Focus:** visible on every control. `focus-visible` ring of 2px in `--color-focus`, with a 2px offset. Never removed.
- **Targets:** at least 44 by 44px on phones; at least 24 by 24px on desktop.
- **Status:** every status shows a word, with an icon where it helps. Colour is never the only signal (approved).
- **Motion:** every movement has a reduced-motion equivalent (section 6.2).
- **Map text alternative:** each flare point has an accessible name in the form "Site name, volume for year." The hidden site list (section 8.1) is not a separate screen; keyboard and screen-reader users reach any site through it, and the selected site's figures are plain text in the right column.
- **Screen-reader summary (approved):** a visually hidden live region beside the map announces the selected site and year. It updates once per selection, not on every pan.
- **Text scaling:** layouts work at 200% zoom with no horizontal scrolling on phones.
- **Language:** `lang="en-GB"` on the root element (British English).

## 10. Copy (approved at Gate 3)

Copy is reproduced exactly as approved. No em dashes in interface copy. Any change needs owner approval. The standard interface labels outside this list, and the Stage 3 wording in section 5.5, were approved on 23 December 2026 as drafted.

- **Navigation:** Map, Ask, Report, Method
- **Opening headline:** Where gas is burned, month by month
- **Opening supporting line:** Satellite estimates of flaring at sites worldwide, from 2012 to 2025.
- **Freshness:** Data covers January 2012 to December 2025.
- **Ask panel title:** Ask about the data.
- **Ask panel helper (copy change, approved):** Answers use the published figures. Each answer shows the years and months it covers.
- **Ask placeholder:** Which site flared most in a given year?
- **Site caption (copy change, approved):** Estimated volume by year, from satellite detections.
- **Empty year (copy change, approved):** No figures for this year.
- **Report title:** Report a flare.
- **Report step 1:** Add a photo of the flare. Please leave out people and homes.
- **Report step 2:** Confirm the location. Your report appears on the map as a resident report.
- **Send:** Send report
- **Success:** Report published. Staff can hide it if it needs review.
- **Failure:** We could not send your report. Your photo is still here. Try again.
- **Offline:** You are offline. You can still read saved figures. Reports need a connection.
- **Method sections:** as section 5.5.
- **Footer:** as section 5.6.

## 11. Assets

| Asset | Role | Source | Status |
|---|---|---|---|
| Logo | Symbol only, no wordmark or text | `assets/soot-icon.png` in the repository, supplied by the owner | Supplied; used as supplied in the header at 40 by 40 pixels |
| Header logo | Symbol in the top bar and side navigation | The logo file, served as a generated size | The file's own off-white background keeps the symbol legible on the dark side |
| Favicon and PWA icons | Browser tab and home screen | Generated at build from a tight crop of the logo file (APP_BLUEPRINT section 4.1) | The flame stays visible at 16 pixels in the preview; repeated at build |
| Repository assets | The logo master | https://github.com/dr4ken-soul/Soot/tree/main/assets | `soot-icon.png` |
| Flare points | Data graphic | Generated from the dataset in the map layer | Real data |
| Basemap | Map background | OpenFreeMap vector tiles | Real service; outage risk recorded |
| Outline fallback | Basemap fallback | Vector country and coastline data from Natural Earth (public domain), bundled with the app | Used only when tiles fail |
| Device mockups | Method page figure | Blender renders of real captures, unbranded models | Produced after the app is built (DEVICE_MOCKUP_GUIDE.md) |
| Citizen photos | Report content | Residents, submitted through the report flow | Real; labelled resident reports |
| Icons | UI glyphs | Hand-authored inline SVG, 24px, 2px stroke | Approved |

**Header logo markup:**

```html
<!-- LOGO: assets/soot-icon.png, supplied by the owner. Show the symbol alone, at 40 by 40 pixels, with no wordmark or text beside it. Use the file as supplied. Do not redraw, trace, recolour or generate a mark. -->
<img src="/icons/soot-icon-192.png" width="40" height="40" alt="Soot" class="size-10 rounded-sm" />
```

**Basemap outage risk (recorded):** OpenFreeMap has no service guarantee. The outline fallback keeps the flare points and the rail usable when the basemap fails.

## 12. Responsive behaviour

| Breakpoint | Layout | Navigation | Ask and report | Site detail |
|---|---|---|---|---|
| 390px to 767px (phone) | Full-screen map | Top bar and menu sheet | Bottom sheet and step sheet | Full page |
| 768px to 1023px (tablet) | Icon side navigation, map, 320px right column | Icons with tooltips | Right column | Right column |
| 1024px and above (desktop) | Full side navigation, map, 360px right column | Labelled side navigation | Right column | Right column |

Below 390px the layout is not supported (approved minimum).

## 13. Acceptance criteria

Each criterion must pass before the product is called complete.

1. The first screen is the map, with the headline, the supporting line and the freshness line. No landing page exists.
2. Selecting a flare point draws its yearly series in the rail within 300ms and moves the map to the site within 600ms.
3. Every number on the product uses the monospace face with tabular figures.
4. The Ask panel answers only from the published figures, shows the years and months covered, and states plainly when it cannot answer.
5. A question with no answer shows the cannot-answer copy. A retry is offered after 10 seconds.
6. A report cannot be sent without the confirmation step, and cannot be sent twice from one click.
7. Offline: saved figures remain readable, the report flow shows the offline copy and sends nothing.
8. Reduced motion: every movement is instant and every state keeps its text.
9. Keyboard: every control is reachable, focus is always visible, Escape closes every sheet and dialog, and every site is reachable through the hidden site list.
10. Contrast: body text on the rail is at least 7:1; secondary text is at least 4.5:1; every status has a word.
11. Layout: no horizontal scrolling at 390px; every phone touch target is at least 44px.
12. Attribution: the OpenFreeMap and OpenStreetMap attribution is visible on the map and in the footer at every size.
13. The method page states the data limits as approved and includes the pipeline diagram.
14. No API key appears in the client bundle, verified by searching the built output.
15. The copy matches section 10 exactly.
16. The site works as an installable PWA and loads its shell offline.
17. `lang="en-GB"` is set, and no em dash appears in any interface text.
18. The account gates G1 to G10 (section 5.8) pass.

## 14. Decision ledger

| Item | Decision | Status |
|---|---|---|
| Name | Soot | approved |
| Product type | Responsive web app, installable PWA | approved |
| Devices | Desktop first; phones from 390px | approved |
| Browsers | Current versions only | approved |
| Accessibility | WCAG 2.2 AA; AAA text contrast | approved |
| Identity and direction | Field record of burning; Direction 1 layout | approved |
| Dials | 5 / 4 / 6 | approved |
| Typography | Option A: serif display, sans body, monospace numbers | approved |
| Colour | Dark map ground with light reading rail | approved |
| Icons | Hand-authored inline SVG | approved |
| Map gestures and keyboard | As section 8.1 | approved |
| Report confirmation | Confirmation before sending | approved |
| Phone sheets | Outside tap closes; draft kept | approved |
| Question failure | Plain statement; retry after 10 seconds | approved |
| Stale answers | Both shown, each labelled with its question | approved |
| Refresh | Restores selected site, year, view and panel | approved |
| Offline reporting | Reports need a connection; no queue | delegated |
| Required states | Offline; site with no data; submitted; failed | delegated |
| Freshness | Date range; a year per site figure; a year and month per world and country figure | delegated |
| Opening screen | Map-led | delegated |
| Panel placement | Question panel and site detail beside the map on desktop | delegated |
| Right column | One panel at a time | approved |
| Method page | Single essay column; pipeline diagram | delegated |
| Footer | Attribution and licence, plus report prompt | approved |
| Report flow | Phones: step sheet; desktop: right column | approved |
| Map recipe | Spatial selector with synchronised detail (recipe 26) | approved |
| Site detail recipe | Detail pane (recipe 18) with overview content (recipe 19) | approved |
| Ask panel recipe | Conversation workspace (recipe 23) | approved |
| Method recipe | Before, process and outcome (recipe 4) | approved |
| Footer recipe | Closing action, quiet (recipe 16) | approved |
| Licence | Non-commercial; attributed | delegated |
| Photo model | Groq `qwen/qwen3.8-27b`; Zero Data Retention on | approved |
| Photo store and reports | Supabase: private Storage bucket and Postgres table | delegated |
| Account access | Anyone can sign up; only accounts in `staff_members` see the staff page and hide reports | approved |
| Sign-in method | Email and password; email confirmation link; forgot password | approved |
| Resend gap | 60 seconds per address; no cap on links | approved |
| Session length | Up to 3 days, ended by sign-out | approved |
| Staff link | Footer link to `/staff` | approved |
| Performance budgets | APP_BLUEPRINT section 11 | approved |
| Dependencies | APP_BLUEPRINT section 12; versions pinned at install | approved |
| Hiding photos | Photo is deleted on hide | delegated |
| Site data | Annual per site; monthly for the world and five countries | delegated |
| Copy for years | Site caption, empty year, Ask helper wording | approved |
| Staff hide copy | Hide dialog and outcomes (section 5.8) | approved |
| Account copy | Dialog, sign-in and sign-up copy (section 5.8) | approved |
| Sign-up resend | "Send a new link" on the sign-up confirmation and the sign-in form, with the 60-second gap | approved |
| Keyboard access to sites | Visually hidden, focusable list of the selected year's sites (section 8.1) | approved |
| Licence link | Footer licence line, anchor `#licence` | approved |
| Institute name | Payne Institute for Public Policy, in the method page and footer | approved |
| Interface labels and Stage 3 wording | As drafted in sections 5 and 10 | approved |
| Ask panel answers | Only from published figures; years and months cited | delegated |
| Photo retention | Kept only while the report is published; removed when hidden | delegated |
| Basemap | OpenFreeMap vector tiles, dark style | delegated |
| Map library | MapLibre GL JS | delegated |
| Device mockups | Blender renders of real captures; unbranded models; method in DEVICE_MOCKUP_GUIDE.md | delegated |
| Framework | Next.js with Tailwind; literal class strings | delegated |
| Services | OpenFreeMap, Groq, Supabase, Deployxa | delegated |
| Logo | Symbol only, `assets/soot-icon.png`, used as supplied | approved |
| Favicon and PWA icons | Generated at build from a tight crop of the logo file (APP_BLUEPRINT section 4.1) | approved |
| Landing page | None; the map is the front door | approved |
| Copy | As section 10 | approved |
| Exact colour hex values | Section 4.1 | approved |
| Screen-reader summary | Section 9 | approved |
| Project location | https://github.com/dr4ken-soul/Soot, branch `main` | provided by owner |
| Package manager | npm | approved |
| Next.js version | Pinned at install; verified at build | delegated |

## 15. Build-time checks (no decisions open)

- **Next.js version:** pinned at install and verified at build. The package manager is npm (approved).
- **Logo and favicon legibility:** the symbol is near-black on an off-white background, about 17:1. The favicon uses a tight crop of the logo file, and the flame stays visible at 16 pixels in the preview. The check is repeated at build.
- **Dataset release identifier and file names:** verified at build and recorded in the manifest.
- **Basemap outline fallback source:** Natural Earth, public domain (naturalearthdata.com/about, read 22 December 2026).
