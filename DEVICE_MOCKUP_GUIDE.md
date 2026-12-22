# Soot: Device Mockup Guide

**Status:** Approved at Gate 9 (revision 2). This guide tells the builder how to produce the device mockups for the method page. Mockups show the real app, inside a device that is either unbranded or licensed for this use. They are never generated, hand-drawn or made from a screenshot of a different app.

## 0. Complete implementation rule

This is a command, not advice. Any agent reading this file must follow it.

When the owner says "build completely", implement everything from beginning to end: every requested feature, function, integration, configuration and deployment. Live integrations are required, not local-only or mock versions.

Nothing may be skipped, postponed or left unfinished. Run all possible tests, verify functionality and fix every issue found.

The only acceptable remaining steps are (1) `.env` credentials or secrets that require the owner's input, and (2) final live testing or confirmation that requires the owner's participation.

Never claim a task is complete while any implementation remains unfinished. If genuinely blocked, explain the blocker and exactly what is needed.

**Definition of done:** everything requested is fully built, integrated both locally and live, configured and verified, with nothing outstanding except the two permitted steps above.

## 1. What a mockup is for in Soot

The method page explains where the figures come from and what they can and cannot show. The mockups do one job on that page: they show a reader what the live app looks like on a phone and on a laptop, so the reader trusts that the numbers come from a real product and not a slide deck.

A mockup therefore has three obligations:

1. **Truth.** The screen inside the device is a real capture of the built app, taken at a stated date, with real data for a stated year.
2. **Legibility.** A reader can read the headline, a site name and a figure at the size the mockup is shown on the page.
3. **Restraint.** The device is a frame, not a showpiece. It must not add lighting, reflections or props that make the product look more finished than it is.

## 2. The three mockups to produce

| Mockup | Screen content | Device | Used in |
|---|---|---|---|
| M1: Phone, map | The map screen with one site selected and its detail sheet closed | Phone, portrait | Method page, first figure |
| M2: Phone, report | The report flow, step 2, with a location placed | Phone, portrait | Method page, first figure, second frame |
| M3: Laptop, desktop shell | The three-column desktop layout with the map and the site detail in the right column | Laptop, landscape | Method page, second figure |

Each mockup is shown at a width the method page can fit: phones at no more than 360px wide on desktop and full width on phones; the laptop at no more than 720px wide on desktop and full width on phones.

## 3. Tools: what was chosen and why

Research date: 21 December 2026. Versions and prices change; the builder must re-check the points marked **verify at build**.

| Tool | Result of research | Decision |
|---|---|---|
| **Blender 5.2 LTS** | Current long-term-support release, supported until July 2028. Blender 5.3 is the current stable release at the time of research, but LTS is the safer choice for a deliverable. The built-in glTF exporter is enabled by default. | **Chosen.** Free and open source (GPL). Runs on Windows. |
| Blender 5.3 | Current stable release at the time of research, supported for a shorter period than LTS. | Not chosen for production. Usable if a 5.3-only feature is needed. |
| Rotato | Mac-only desktop app. The Windows route is a separate web subscription. Pricing was reported as one-time payments of $79, $89 or $199 for the Mac app, with figures varying across sources. | **Not chosen.** The builder works on Windows, and the Mac app does not run there. |
| Shots, Deviceshots | Browser-based device mockups. Fast, but limited control over geometry, lighting and licence terms. | **Not chosen.** Less control than the premium brief requires. |
| React 3D Mockups | Live DOM content inside rendered devices in a React scene. A 2026 library, MIT-licensed according to its documentation. | **Not chosen for the method page.** It would make the method page heavy, and it adds GPU cost and input complexity for a static figure. |
| Meshy and similar AI-generated models | Some are CC0. Quality and topology vary; the source and provenance of each model are harder to verify. | **Not chosen.** Provenance matters more than novelty for a device the reader must trust. |
| Apple Design Resources | Apple's official artwork, under Apple's own licence. The bundle's guidance says its terms are separate from a general right to market a device. | **Not used.** Unbranded models avoid the question entirely. |
| Blender MCP (agent control of Blender) | Community project. Runs Python inside Blender, with an unauthenticated local socket, by default. | **Not used.** The renders are produced by hand in Blender, which keeps the builder in control of every file. |

**Unbranded device models, chosen:** the "Phone and Laptop Mockup" set by vinish.dev, released under CC BY 4.0. It includes a phone, a laptop and a tablet with blank screens mapped to the full 0 to 1 texture range, in GLB, glTF, OBJ and STL formats. It requires attribution and no login. Confirmed on 22 December 2026 at vinish.dev: the page states CC BY 4.0 and asks for the credit line "Phone Mockup" by vinish.dev, CC BY 4.0. Use the model as published, or say what was changed, and record the retrieval date.

**Attribution wording (from the publisher's own licence text):** "Phone Mockup" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. If the model is changed, say so after the credit, for example "recoloured".

**Fallback models:** community phone models on BlendSwap are CC0 in many cases, but many are built for old Blender versions. Use one only after checking its licence page, its Blender version and its screen mapping. Record the choice in the attribution file.

## 4. Capture sizes (match the screen's real aspect ratio)

The screen inside each device must show the capture without stretching. Capture the app at the sizes below, then map the capture onto a screen whose aspect ratio matches it.

| Mockup | Viewport (CSS px) | Device pixel ratio | Capture size (px) | Aspect ratio |
|---|---|---|---|---|
| M1, M2 (phone) | 390 x 844 | 3 | 1170 x 2532 | 390 : 844 (about 0.462) |
| M3 (laptop) | 1440 x 900 | 2 | 2880 x 1800 | 1440 : 900 (1.6) |

**Capture rules:**

- Use the built app, running the production build, not the development server.
- Use real data: the latest year in the dataset (2025), one real site with its yearly series.
- Hide any browser chrome. The capture is the app only.
- Show the status state that is true: for M2, the step 2 state with a location placed, and no fake "sent" confirmation.
- Save the capture as PNG, lossless, with the file name `m1-phone-map-YYYYMMDD.png` (date of capture).
- Record the release identifier and the year shown in a text file beside the capture.

Do not edit the captures to add or remove interface elements. Cropping to the exact viewport is the only allowed edit.

## 5. Building a mockup in Blender (step by step)

These steps assume Windows and Blender 5.2 LTS. They are written for a builder who has not used Blender before.

### 5.1 Install and set up

1. Download Blender 5.2 LTS for Windows from blender.org. Install it with the default options.
2. Open Blender. Choose **Edit > Preferences > Add-ons** and confirm that the built-in **Import-Export: glTF 2.0** add-on is enabled. It is enabled by default in current releases; if it is not, enable it.
3. Set the scene units to metric: **Scene Properties > Units > Unit System: Metric**, scale 1.0.
4. Set the colour management view to **Standard** under **Render Properties > Color Management**. Standard keeps the app's colours exactly as captured. Filmic and AgX change colours and must not be used for these mockups.

### 5.2 Import the device model

1. **File > Import > glTF 2.0** and select the phone GLB file.
2. In the **Outliner**, check that the model has one object for the body and one for the screen, or one object with a screen material. Note the names.
3. Select the screen object. In the **Object Data Properties** tab, confirm it has a UV map. Open the **UV Editing** workspace. The screen's UV island should fill the 0 to 1 square.
4. If the screen's UV island does not fill the square, the screen must be mapped manually. Record this in the attribution file as a change.

### 5.3 Put the capture on the screen

1. Open the **Shading** workspace. Select the screen object.
2. In the **Material Properties** tab, select the screen material, or create one.
3. Use a **Principled BSDF** node. Set **Base Colour** to an **Image Texture** node, and load the M1 or M2 capture PNG.
4. Set the image's **Color Space** to **sRGB**. A wrong colour space is the most common reason a screenshot looks washed out.
5. Set **Interpolation** to **Closest** for crisp interface text, or **Linear** if the capture is downscaled heavily. Check the render at 100% zoom.
6. Connect the **Emission** input to the same image, with **Emission Strength** set to 1.0. This keeps the screen bright without a light source pointing at it.
7. Set **Roughness** to 0.1 and **Specular** to 0.3 on the glass layer, so the screen reads as glass without a strong reflection.
8. If the capture aspect ratio and the screen's UV aspect ratio differ, adjust the image's **Mapping** node scale (not the capture file) so the capture is cropped to fit, not stretched.

### 5.4 Set up the scene

1. **Background:** in **World Properties**, set **Color** to `#0E1110` (the Soot ground). This is the only background colour for these mockups.
2. **Key light:** **Add > Light > Area**. Size 2 m, Power about 300 W. Place it up and to the left of the device, about 45 degrees from the front.
3. **Fill light:** **Add > Light > Area**. Size 3 m, Power about 80 W. Place it to the right, lower than the key light.
4. **No HDRI** unless its licence has been checked and recorded. Do not use an HDRI from an unknown source.
5. **Floor and shadow:** a plane under the device with a Principled BSDF in `#0E1110` and a roughness of 0.9. This gives a soft contact shadow without a visible floor edge.
6. **Props:** none. The device stands alone.

### 5.5 Camera

1. **Add > Camera.** In **Object Properties**, set **Focal Length** to 50 mm. A longer lens reduces distortion, which keeps the screen's text true.
2. Position the camera about 1.5 to 2 metres from the device, at the device's screen height, facing it straight on or with up to 10 degrees of rotation.
3. Use **View > Frame Selected** and then set the camera so the whole device fits with about 10% margin on each side.
4. Turn on **Camera > Depth of Field** only if the device is in focus. For these mockups, keep depth of field off. The reader needs every word on the screen to be sharp.
5. Set the camera as the active camera (**Scene Properties > Camera**).

### 5.6 Render

1. **Render Properties:** set the engine to **Cycles**. Set **Samples** to 128 and enable **Denoising**.
2. **Output Properties:** set **Resolution** to 2400 x 3000 for phones, and 2400 x 1500 for the laptop. Set the **File Format** to **PNG**, **Color** to **RGB**, **Color Depth** to 8-bit. The background is opaque, so transparency is not needed.
3. **Render > Render Image.** Check the result at 100% zoom, especially the screen text.
4. Save the render as `m1-phone-map.png`, `m2-phone-report.png` or `m3-laptop-shell.png`.
5. Save the Blender file as `design/mockups/m1-phone-map.blend` in the repository, so the render can be reproduced.

### 5.7 Optional: glTF export for the web

Only if a mockup is to be shown as an interactive 3D model, and only after the owner approves it. The default is a static PNG.

1. **File > Export > glTF 2.0 (.glb/.gltf)**.
2. Choose **glTF Binary (.glb)**, **Apply Modifiers** on, **Compression** on.
3. Check the file size. Keep it under 2 MB. Record it in the manifest.

## 6. Export for the web

1. Export each render as WebP (quality 85) and as PNG at the same size, using a converter that the builder verifies at build (for example, Squoosh or a command-line tool with a recorded version).
2. Serve the WebP with a PNG fallback using the `<picture>` element.
3. Set the image width and height attributes to the rendered size, to avoid layout shift.
4. Store the files in `public/mockups/`.

## 7. Placing the mockups on the method page

Use this markup pattern. Replace the file names and sizes with the real ones.

```html
<figure class="mx-auto my-12 max-w-[360px] md:max-w-none">
  <picture>
    <source srcset="/mockups/m1-phone-map.webp" type="image/webp" />
    <img
      src="/mockups/m1-phone-map.png"
      width="1200" height="1500"
      alt="Phone showing the Soot map with flare points across a dark background, and one site selected."
      class="h-auto w-full rounded-sm"
      loading="lazy"
      decoding="async"
    />
  </picture>
  <figcaption class="mt-4 font-body text-sm text-rail-muted">
    Screens captured from the live app, {month year}. Device model by vinish.dev, CC BY 4.0.
  </figcaption>
</figure>
```

Rules for the figure:

- The alt text describes what is shown, not that it is a mockup.
- The caption states the capture source and the capture month, so the reader knows how current the screens are.
- The attribution line is required by the model's licence. It appears in the caption, and it also appears in the project's attribution file.
- `loading="lazy"` is used for every mockup below the first screen. The first mockup loads eagerly only if it is above the fold on desktop.

## 8. Quality checks before a mockup ships

Every item must pass. Record the result in the build log.

| Check | How to check | Pass condition |
|---|---|---|
| Truth | Compare the render with a fresh capture of the live app | The screen content is identical to the capture |
| Sharpness | View the render at 100% | Every screen word is sharp; no smearing |
| Colours | Compare a flare point and the ground colour with the app | Colours match within the screen's own rendering |
| Aspect | Check that circles on screen stay circular | No stretching of the capture |
| Brand | Search the render for any logo or manufacturer mark | None present, except the Soot symbol that the real app shows |
| Labels | Read the caption and the alt text | State the real capture, date and licence |
| Size | Check the file sizes | Each WebP under 300 KB at the rendered size |
| Accessibility | Run the alt text through the accessibility check in the end-to-end tests | Passes |
| Attribution | Check the caption and the attribution file | Credit and licence present |

## 9. What not to do

- Do not draw a device by hand in SVG or CSS and call it a mockup. A flat bezel is acceptable only as a clearly labelled responsive preview, and it is not used on the method page.
- Do not generate a device, a screen or any interface text with an image model.
- Do not show a screen that is not the live app. A prototype must be labelled "Prototype".
- Do not add a logo, a manufacturer mark or an operating-system status bar that does not come from a real capture.
- Do not use Apple artwork or any device that carries a manufacturer's mark.
- Do not use an HDRI, a texture or a model from an unrecorded source.
- Do not apply filters, glows or gradients to the capture.
- Do not use lighting or reflections that make the screen look brighter or sharper than the real app.

## 10. Attribution file

Create `design/mockups/ATTRIBUTION.md` with one entry per third-party asset:

```
Asset: Phone Mockup (device model)
Author: vinish.dev
Source: https://vinish.dev/free-3d-models/
Licence: CC BY 4.0
Changes: none (or describe the change, for example "recoloured")
Used in: m1-phone-map.png, m2-phone-report.png
Retrieved: YYYY-MM-DD
```

Add an entry for every model, HDRI, font or texture used. A mockup without a complete entry does not ship.

## 11. Production order

1. Confirm the app runs in production mode and the captures are taken (section 4).
2. Install Blender 5.2 LTS and set it up (section 5.1).
3. Download and record the device model (section 3). Import it (section 5.2).
4. Build M1 first: put the capture on the screen, set up the scene, the camera and the render (sections 5.3 to 5.6).
5. Check M1 against section 8. Fix any failure before continuing.
6. Repeat for M2 and M3.
7. Export web versions (section 6). Place the mockups (section 7).
8. Complete the attribution file (section 10).
9. Run the quality checks (section 8) on the live method page.

## 12. Build-time checks (no decisions open)

- **Device model download:** confirmed on 22 December 2026 (CC BY 4.0, no login). Record the retrieval date at download.
- **Blender version:** Blender 5.2 LTS is supported until July 2028 (blender.org), confirmed on 22 December 2026. Record the version used.
- **Captures:** the mockups depend on the built app. They are produced last, after the acceptance tests pass.
