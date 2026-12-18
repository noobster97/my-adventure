# 06 · 3D and asset production strategy

## 1. What 3D is actually needed

Deliberately little: **one hero model, one room, a set of stills.** Quality comes from that one object being excellent.

| Asset | Description | Budget (compressed) |
| --- | --- | --- |
| **ORIGIN part** | 6 named nodes (`part_01`…`part_06`), bevels on every edge (no razor-sharp CG edges), engraved part numbers, subtle machining detail | ≤ 120k triangles full tier, ≤ 40k lite; ≤ 450 KB GLB with Meshopt |
| **Line geometry** for the drawn view | Authored edge/silhouette lines per part, exported with the model | Included in the GLB |
| **Room** | Arched niche wall, back wall, plinth, floor: simple shapes | ≤ 5k triangles; built in code or in the GLB |
| **Baked lighting** | AO and a contact-shadow texture for the plinth (used by the Lite tier instead of real-time shadows) | 1 × 1024² KTX2, about 150 KB |
| **Environment map** | Small studio HDR for reflections; or generated at runtime (`RoomEnvironment`, as in the study) | 0 KB if generated, ≤ 200 KB if an HDR is used (CC0, e.g. Poly Haven) |
| **Machining detail** | Concentric anisotropic roughness / normal detail | 1–2 × 512² KTX2 |
| **Stills** | Pre-rendered images of: assembled, exploded, drawn, each revision state (Path) | AVIF/WebP, 40–90 KB each, 2 widths |
| **Drawn-view SVGs** | The same part as SVG line drawings (assembled, exploded, per revision) for no-WebGL and print | 5–20 KB each |

**Total 3D payload for a full-tier first visit: target ≤ 1 MB, hard limit 1.5 MB**, all loaded after first paint.

## 2. How the model gets made: scripted, not sculpted

The concept was chosen so that the hero object can be built **procedurally** to a high standard:

1. **Profiles as data.** Each part is defined by a 2D lathe profile, gear/extrude parameters and bevel sizes in a JSON file (the study's `PARTS` array is an early version).
2. **Blender Python script** (`tools/model/build_origin.py`) builds the parts from that data: lathe → bevel → weighted normals → engrave part numbers → UVs → named nodes. Runs headless (`blender -b -P`), so it is reproducible and versioned.
3. The same script **renders the stills** (Cycles) and **exports line geometry** (Freestyle/edge-split) so stills, SVGs and the live scene always match.
4. **glTF Transform pipeline** (`tools/model/optimize.sh`): `dedup → prune → weld → simplify (lite LOD) → meshopt → ktx2 (UASTC for normal/ORM, ETC1S for colour)`.
5. **Runtime:** `GLTFLoader` with `MeshoptDecoder` and `KTX2Loader` (transcoder files self-hosted in `/public`).

Fallback if Blender is not workable in the build environment: build the same geometry at runtime in three.js from the JSON profiles (the study proves this looks decent), and pre-render stills from the browser with Playwright.

**Custom vs bought assets:** everything custom. Marketplace models would contradict "this is mine" and bring licensing questions.
The only third-party 3D input may be a **CC0 HDRI** (no attribution required), recorded in `ASSETS.md`.

## 3. Materials

| Part | Material | Notes |
| --- | --- | --- |
| 01 Base plate | Dark anodised aluminium | Fine concentric turning marks |
| 02 Toothed ring | Brushed steel | Sharp but bevelled teeth catch the key light |
| 03 Stacked collar | Dark steel | Grooves read as data "layers" |
| 04 Core | Black lacquer, clear coat; thin orange inlay at the equator | The only colour in the render |
| 05 Orbit ring | Brass | Tilted; the only warm metal |
| 06 Spindle | Polished steel | Points "up" (future) |

All `MeshPhysicalMaterial`, sharing one environment map. Total unique materials ≤ 6 (draw calls ≤ 30 for the whole scene).

## 4. Animation of the model

No baked animation clips are needed: separation, rotation and the view switch are procedural transforms driven by the GSAP timeline.
That keeps the GLB small and the motion editable in code.

## 5. Media (2D)

- Screenshots: WebP/AVIF, ≤ 1600 px, through Astro's image pipeline; `alt` text written per image.
- Videos: existing recipe (H.264, muted, poster, ≤ about 1 MB, load only when visible); add a WebM/AV1 version if it saves ≥ 30 %.
- Open Graph images per page: generated at build time from a template in the drawing style (title block + part drawing).

## 6. Licensing record

An `ASSETS.md` file lists every non-code asset with its source and licence: fonts (OFL), HDRI (CC0, if used), icons (if any; the
current site's `assets/icons/*.svg` brand marks are trademarks of their owners and should only be used to name technologies, as they are now).
