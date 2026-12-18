# 04 · Technical architecture

## 1. Summary

| Layer | Choice | Why (details in doc 05) |
| --- | --- | --- |
| Site framework | **Astro** (static output), TypeScript | Content-first static HTML, zero JS by default, typed content collections, per-page code splitting, official GitHub Pages action. |
| 3D | **Three.js** (`WebGLRenderer`, WebGL 2), vanilla TypeScript | Mature, smallest dependency surface; the scene is one object, not an app that needs a React tree. WebGPU not needed for this scene. |
| Animation | **GSAP** + ScrollTrigger (free, including commercial use) | Reliable scroll-linked timelines and pinning; one timeline drives both DOM and 3D. |
| Interactive islands (lab, diagrams) | **Svelte 5** components via Astro islands (or vanilla TS custom elements; decision D6) | Compiled, tiny runtime, good for stateful UI such as simulations. |
| In-browser Postgres (lab L2) | **PGlite** (loaded only on request) | Real PostgreSQL in WebAssembly; matches the stack you actually use. |
| Styling | Plain CSS with custom properties (design tokens), CSS layers, container queries | No utility framework needed for a bespoke design; tokens drive both views. |
| Hosting | **GitHub Pages**, built and deployed by **GitHub Actions** | Static output is sufficient; no server needed (doc 08). |

Everything is static. There is **no backend, no database server and no secret** anywhere in the site.

## 2. Rendering approach: progressive layers

```
Layer 0  HTML + CSS            Complete content, drawn-view SVG of the object, works with JS off.
Layer 1  Small JS (≈10 KB)     Nav, capability detection, reduced-motion handling, View Transitions, hash redirects.
Layer 2  Scene (lazy)          three.js + scene code + model: loaded after first paint, only if the device qualifies.
Layer 3  Islands (lazy)        Lab experiments, interactive diagrams: loaded when scrolled near or opened.
```

The **capability check** (Layer 1) chooses a tier before loading Layer 2:

| Tier | Conditions | What the visitor gets |
| --- | --- | --- |
| **Full** | WebGL 2, not Save-Data, not reduced motion, enough GPU (renderer string and a short frame-time probe), desktop or capable phone | Full scene, shadows, environment lighting, scroll-linked assembly |
| **Lite** | Weak GPU or phone, or the probe misses frame budget | Same scene with lower pixel ratio, no shadow map (baked shadow texture instead), fewer segments |
| **Still** | Reduced motion, Save-Data, no WebGL 2, scene load failure or timeout | Pre-rendered stills of the key states (assembled, exploded, drawn) and SVG drawings; no canvas |

At runtime an **adaptive quality governor** watches frame times and steps down DPR → shadows → tier if needed. A failed chunk or model load falls back to Still silently, with a console warning only in development.

## 3. Project structure (proposed)

```
/
├─ astro.config.mjs            site + base path (doc 08)
├─ src/
│  ├─ content/                 projects/, parts/, experience/, lab/, diagrams/, site.yaml
│  ├─ content.config.ts        Zod schemas: the build fails on missing or unverified claims
│  ├─ layouts/                 Base, Sheet (project), Bench (lab)
│  ├─ components/
│  │  ├─ chrome/               Nav, TitleBlock, SectionHeader, Coordinates
│  │  ├─ drawing/              Leader, Dimension, Hatch, PartDrawing (SVG), ArchitectureDiagram
│  │  ├─ work/                 Register, RegisterRow, SpecimenPreview, DecisionLog
│  │  └─ path/                 RevisionTable
│  ├─ islands/                 lab/PaymentAnatomy.svelte, lab/SchemaBench.svelte, DiagramPlayer.svelte
│  ├─ scene/                   (vanilla TS, framework-free)
│  │  ├─ index.ts              boot(canvas, tier) → controller
│  │  ├─ capability.ts         tier detection + governor
│  │  ├─ stage.ts              renderer, camera, resize, render loop (render on demand when idle)
│  │  ├─ lighting.ts           key/rim/fill, environment map
│  │  ├─ origin-part.ts        loads model, materials, part handles
│  │  ├─ views.ts              rendered ↔ drawn crossfade (shader uniform), outline pass
│  │  └─ timeline.ts           GSAP timelines bound to DOM sections
│  ├─ styles/                  tokens.css, base.css, type.css, drawing.css, views.css
│  └─ pages/                   index, core, work/[slug], lab/[slug], path, contact, resume, 404
├─ public/
│  ├─ models/origin.glb        Meshopt + KTX2 compressed
│  ├─ stills/                  AVIF/WebP posters of each scene state
│  └─ fonts/                   self-hosted WOFF2 subsets
├─ tools/                      model build script (Blender Python), gltf-transform pipeline, still renderer
├─ tests/                      Playwright e2e + visual snapshots, axe checks
└─ .github/workflows/deploy.yml
```

## 4. 3D architecture

- **One canvas, fixed behind the page**, shared by Origin and Core. It is mounted once and survives in-page scrolling; project and lab pages do not load it unless they use it (a sheet hero may reuse the scene with another camera).
- **Scene graph:** `stage` (renderer, camera) → `room` (niche, plinth, floor) → `part` (6 named nodes from the glTF, each with its own material set). Parts are found by node name, so the model can be replaced without code changes.
- **The view switch:** each part material is a `MeshPhysicalMaterial` extended through `onBeforeCompile` with a `uDrawn` uniform that blends the lit result toward paper colour; edges come from authored line geometry (exported with the model) or a screen-space outline pass (normal + depth edge detection). Line geometry is preferred: crisper, and it matches the SVG drawings exactly.
- **Render on demand:** when nothing moves (idle turn paused while offscreen, tab hidden, or reduced motion), the loop stops. An `IntersectionObserver` pauses the canvas when it is out of view.
- **Labels and leader lines are DOM/SVG**, positioned from projected 3D anchor points each frame. Text stays crisp, selectable and accessible.
- **Picking:** a raycast on pointer move, throttled; hits map to the same part IDs as the DOM part list.
- **Colour management:** sRGB output, ACES or AgX tone mapping (choose by look test in Phase 2), physically correct lights.

## 5. Animation architecture

- **Single source of truth:** DOM state (current section, active part) drives the scene. GSAP timelines write to a small store; the scene reads from it each frame. The scene never owns application state.
- **ScrollTrigger** pins the Core section and scrubs one master timeline: `assemble → explode → step parts → view switch`. Timeline progress maps to scene uniforms and object transforms.
- **DOM motion:** CSS transitions for hover/focus; GSAP only for sequenced or scroll-linked motion; View Transitions API for page changes.
- **Reduced motion:** a single `motion` flag (from `prefers-reduced-motion` plus an on-site toggle) switches every timeline to its end states and disables pinning.
- **Easing vocabulary:** two curves only: `power3.inOut` for mechanical movement (parts), `power2.out` for UI. Mechanical motion never overshoots: these are machined parts.

## 6. Content management

- Content in `src/content/` as Markdown/MDX + YAML, validated by Zod schemas in `content.config.ts`.
- Required fields per project (doc 03). Outcome entries carry `verified: true|false`; unverified outcomes are not rendered and produce a build warning.
- Editing workflow: edit a file on GitHub (works from a phone, like the current rate card) → commit → Actions builds and deploys in about 1–2 minutes.
- Images go through Astro's image pipeline (responsive `srcset`, AVIF/WebP). Videos keep the current ffmpeg recipe (doc 06).
- The existing `data/rate-card.json` and its tooling can be kept as-is if decision D2 keeps `/services`.

## 7. State management

Small and local: one tiny observable store (about 30 lines; no library) for `{ section, activePart, view, tier, motion }`.
Islands own their own state. URL hash or query mirrors shareable state (`/core#part-04`, `/lab/payment?step=4&fault=duplicate-callback`).

## 8. Features that would need a backend (and what we do instead)

| Feature | Needs | Version 1 approach |
| --- | --- | --- |
| Contact form | Server or form service | Direct links (email, WhatsApp, LinkedIn). Optional later: a free form endpoint (see doc 05). |
| Live AI demo (chat with "Syafiq's agent") | API key + server proxy + rate limiting + cost | Not in v1. Recorded replay (lab L3) instead. Possible later with a serverless proxy (cost and abuse risk explained in doc 05). |
| Visitor stats | Third-party | Keep Umami (already in use, no cookies). |
| Résumé gated by request | A person | Keep the WhatsApp/email request flow (decision D7). |
| Live GitHub activity | GitHub API (rate-limited without a token) | Fetch at **build time** in Actions and bake into the page; rebuild on a schedule if wanted. |
