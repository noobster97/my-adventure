# ORIGIN: Stage 1 planning set

Status: **Stage 1, round 3.** Rounds 1 and 2 were rejected. The current proposal is **v4: SYAFIQ MS-06 layout in the Powder & Peach palette (v5)** in [01c](01c-origin-machine.md), awaiting your approval. D2–D4 are decided (doc 10 §4). No website code has been written.

| # | Document | What it decides |
| --- | --- | --- |
| 00 | [Project vision](00-project-vision.md) | Goals, audiences, experience principles, success criteria |
| 01 | [Creative and art direction](01-creative-direction.md) | Round 1 (superseded): the machined-object studies and why they were rejected |
| 01b | [Concept round 2](01b-concept-round-2.md) | Round 2 (superseded): Origin Island, Pasar Malam, Seedbed |
| 01c | [Round 3: The Origin Machine](01c-origin-machine.md) | **Current proposal**: six-frame storyboard, reassembly mechanic, design system |
| 02 | [Experience and interaction](02-experience-design.md) | The visitor journey section by section, transitions, navigation, responsive and accessible behaviour |
| 03 | [Information architecture](03-information-architecture.md) | Sitemap, URLs, content model, project structure |
| 04 | [Technical architecture](04-technical-architecture.md) | Framework, rendering, components, 3D, animation, content, state |
| 05 | [Technology and dependency evaluation](05-technology-evaluation.md) | Options compared, licences, costs, final picks |
| 06 | [3D and asset production](06-3d-asset-strategy.md) | The model, how it is built, optimised and licensed |
| 07 | [Performance and accessibility](07-performance-accessibility.md) | Budgets, capability tiers, fallbacks, SEO |
| 08 | [GitHub deployment](08-deployment.md) | Pages via Actions, base path, domain, migration from the current site |
| 09 | [Implementation roadmap](09-roadmap.md) | Phases, dependencies, tests, acceptance criteria |
| 10 | [Risks and open questions](10-risks-and-questions.md) | Risks, missing content, the decisions that need your approval |

## Design validation

Round 3 v5 palettes (current): [`studies/origin-machine-v5.html`](studies/origin-machine-v5.html) `?p=a|b|c`; v4: [`studies/origin-machine-v4.html`](studies/origin-machine-v4.html), v3: [`studies/origin-machine-v3.html`](studies/origin-machine-v3.html), v2: [`studies/origin-machine-v2.html`](studies/origin-machine-v2.html) with `?f=arrival|core|work|lab|services|path`, or ← / →; serve the repo over http to load the real screenshots. v1: [`studies/origin-machine.html`](studies/origin-machine.html).


Round 2: [`studies/concept-studies-r2.html`](studies/concept-studies-r2.html) with `?c=1` (Origin Island), `?c=2` (Pasar Malam), `?c=3` (Seedbed).

Round 1 (superseded):

[`studies/direction-studies.html`](studies/direction-studies.html) is a working Three.js study of the arrival scene in three directions,
all built on the same six-part object. Open it in a browser (it loads Three.js from jsDelivr):

- `?d=a`: Machined Origin · `?d=b`: Drafting Table · `?d=c`: Signal Strata
- Press **E** or scroll to explode the object; **1 / 2 / 3** switch direction.

Screenshots rendered from it are in [`studies/img/`](studies/img). The study is throwaway code: it shows composition, light and
type, not production quality.

## What was actually researched in this session

- **Repository:** the whole current site was read (`index.html`, the 3D desk tour, rate card, README). Content facts in these documents come from it and from your brief.
- **Web searches (checked this session):** three.js WebGPU renderer status, GSAP licensing, Astro deployment to GitHub Pages,
  GitHub Pages limits, glTF Transform / Meshopt / KTX2 pipeline, Lenis and reduced motion. Sources are listed in the documents that use them.
- **Prototype rendering:** the studies were rendered in headless Chromium (software WebGL) with three.js r187. Real GPU frame rates were **not** measured; that happens in Phase 2.
- **Not done:** reference websites were not opened live in this session. Where references are named, they come from prior knowledge and are labelled as such.

## Round 4: eight openings to choose from (22 Dec 2026)

Working sketches in [`studies/round-4/`](studies/round-4/index.html): Pecah (smash the page, it mends in gold), Siap (builds the
visitor’s own site), Bunyi (projects as gamelan notes), Wayang (shadow play), Sawah (rice field), Kaunter (both sides of a
counter), Batik (live dye). The eighth is the street already built in `site/`. Serve the folder with any static server to open them.
**Decided (22 Dec 2026): the street.** Syafiq chose the finished street site over all eight openings and asked for it to be
more interesting. Added: people who use each shop's system, a monsoon with a reflecting road and umbrellas, customers who come
when a visitor names the empty lot, optional sound, and a kapcai ride with five deliveries. The studies stay here for reference. The SQL double-booking demo was
removed the same day: clients do not read code.

**Decided (23 Dec 2026): the quote.** A demo system inside the visitor's shop was built and removed: Syafiq felt it did not show
the real service. In its place, five questions build the visitor's shop, the price adds up, and a kapcai carries the quote to Syafiq's inbox.

Earlier status: Syafiq likes **Bunyi** best so far. Tap a bar and its project appears as a coloured sand painting. Syafiq sends song links and
the developer makes the melody (`midi-to-notes.cjs` helps with MIDI files); visitors cannot add songs. The Remix button plays an original beat
made in code (kompang, gong, bass, kick) under any song. Songs on the public site must be
free to use or licensed. Waiting for the go-ahead to build the full site.
