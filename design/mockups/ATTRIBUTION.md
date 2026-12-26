# Device mockup attribution

- Captures: the live production app at https://soot-gules.vercel.app, taken 2026-12-25 with headless Chromium at 390x844 (phone, DPR 2) and 1440x900 (laptop, DPR 2).
- Scene: built in Blender (see `scripts/blender-mockup.py`), self-made device blockout, no third-party model.
- Render: Cycles, 16 samples, Standard view transform, background `#0E1110`, lossless PNG 1200x1500 (phone) and 1500x938 (laptop), plus WebP quality 85 for the page.
- Screens: `m1-phone-map.png` (map home), `m2-phone-report.png` (report step 2), `m3-laptop-shell.png` (site detail at desktop size).

## Deviations from DEVICE_MOCKUP_GUIDE.md, recorded

- **Device model.** Section 3 chose the "Phone and Laptop Mockup" set by vinish.dev, CC BY 4.0. The
  build network does not reach vinish.dev, so no third-party model could be downloaded or its licence
  re-checked at build. The mockups use an unbranded device blockout built for this project in Blender
  (`scripts/blender-mockup.py`). No manufacturer mark and no operating-system status bar appear, and
  no image model generated any part of the device or the screen. Section 3 allows another model whose
  licence has been checked and recorded; a blockout built here carries no third-party licence.
- **Render samples.** Section 5.6 asks for 128 Cycles samples. These renders used 16. Blender is not
  installed on the build machine, so a re-render is pending.
- **Captions.** The method page caption states the capture source, the capture month and the device
  source, as section 7 requires.
