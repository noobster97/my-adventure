# 02 · Experience and interaction design

## 1. The journey at a glance

```
00 ORIGIN ──scroll──▶ 01 CORE ──view switch──▶ 02 WORK ─▶ 03 LAB ─▶ 04 PATH ─▶ 05 CONTACT
 rendered              rendered → drawn          drawn       drawn     drawn      drawn (title block)
 "who"                 "what I'm made of"        "proof"     "how I think"  "how I grew"  "let's talk"
```

The homepage is one continuous scroll that **summarises** every section. Each section also has its own page with the full depth
(`/work/<project>`, `/lab/<experiment>`, `/path`). Visitors who want the story scroll; visitors in a hurry use the nav.

## 2. Section by section

### 00 · Origin (arrival)
- **First paint (0–1 s):** the HTML headline, name, one-line role and nav are visible immediately on the graphite ground. A pre-rendered still of the object (AVIF/WebP, around 60 KB) sits where the 3D will be. This still is the LCP candidate along with the headline, so the page is "done" before any WebGL.
- **Scene ready (1–3 s, typical):** the canvas fades in over the still at the same camera angle, so there is no visual jump. The key light "warms up" over 800 ms: the only intro animation. No loading screen, no percentage counter.
- **Idle:** the parts turn very slowly in alternating directions (about 1 revolution per 80 s). The camera eases a few degrees toward the cursor (desktop) or device tilt (Android only; iOS needs a permission prompt, which we do not ask for).
- **Direct interaction:** hovering the object reveals a small mono readout of the part under the cursor (`04 · INTELLIGENCE & AI`). Click/tap or `Enter` on the focused object jumps to Core with that part selected.
- **Copy (draft, to approve):** "Every system has an origin." / "Muhammad Syafiq, software engineer. I build business systems, payment integrations and AI-assisted tools, and I build what comes next."
- **Fast path:** nav at top (`Work · Lab · Path · Contact · Résumé`), always reachable.

### 01 · Core (the assembly)
A pinned, scroll-linked sequence (about 3 screen heights):
1. The object rises off the plinth and **separates along its axis** into six parts. Leader lines draw from each part to its label.
2. Scrolling further **steps through the parts** one at a time: the active part turns toward the camera; the others dim. A text panel beside it shows the capability: 2–3 sentences, the tools, and **links to evidence** (projects and lab experiments that prove it).
3. At the end, the **view switch**: materials fade to paper, edges are inked in, the ground turns from graphite to paper. The exploded render becomes an exploded **drawing** with a **bill of materials** table under it (part, capability, tools, evidence). This table is the most scannable skills summary on the site.

Alternative explanations considered for the same ideas (beyond a plain explode):
- **Cross-section:** cut the object in half to show internals. Strong for "how things work inside"; used on project sheets for architecture, not here.
- **Assembly instructions:** step-by-step "IKEA-style" build of the part. Charming, but slower and harder to scan.
- **BOM first:** a table that you can expand. Most efficient; it becomes the end state and the fallback of the sequence.
The plan combines explode (wonder) → BOM (scan).

Controls: scroll, or the `01–06` part index (buttons, keyboard accessible). With reduced motion, the parts are shown already separated with no scrubbing, and the index swaps the panel instantly.

### 02 · Work (the drawing register)
- **Homepage summary:** a **drawing register**, an editorial table rather than cards. Each row: sheet number, project name, type, year, stack, status (live / internal / archived). Hovering or focusing a row shows a **specimen preview** in the margin: the project's real screen recording or screenshot, framed like a plate in the drawing. This uses assets that already exist (`assets/*-preview.mp4`).
- **Project page (`/work/<slug>`):** a sheet of the set.
  - **Title block** (margin): client/type, year, role, team size, stack, links, status, confidentiality note where needed.
  - **01 Problem**: who had the problem and why it mattered.
  - **02 My contribution**: what I personally did, distinct from the team.
  - **03 System**: an interactive architecture diagram in the drawing style (boxes, flows, data stores). Hover/focus a node to see its responsibility; flows animate one request through the system when played.
  - **04 Decisions**: 2–4 engineering decisions, each with options considered, the choice and the trade-off.
  - **05 Challenges and solutions.**
  - **06 Result**: only verified outcomes; screenshots/video; live link.
  - **Next sheet** link.
- **Per-project 3D worlds:** not in version 1. Each would be a separate modelling job with a high risk of looking like filler. Instead, a project can get **one bespoke interactive diagram**, which carries more credibility. Revisit for one flagship project later (doc 10, D9).

### 03 · Lab (the test bench)
Small, honest, working experiments. Each opens in place, says what it is, and loads its code only when opened.

| # | Experiment | What the visitor does | Why it is worth it | Feasibility |
| --- | --- | --- | --- | --- |
| L1 | **Anatomy of a payment** | Steps through a hosted-payment flow: create bill → redirect → pay → webhook/callback → verify signature → idempotent update → reconcile. Toggle failures ("callback arrives twice", "user closes tab", "signature mismatch") and watch the system handle them. | Directly reflects real work with ToyyibPay, Billplz, Stripe and CHIP; shows backend judgment that a screenshot cannot. | High. Pure client-side simulation in SVG; no provider is contacted. |
| L2 | **Schema bench** | Explore an ER diagram of a representative clinic-queue style schema; run prepared SQL queries against a **real PostgreSQL running in the browser** (PGlite, loaded on demand) and see results and query plans. | Shows PostgreSQL and data-modelling skill concretely. | Medium. PGlite is several MB, so it loads only on request with a clear size note. Schema must be illustrative, not a client's real schema. |
| L3 | **Agent run replay** | Replay a recorded multi-agent coding run (planner → workers → reviewer) as a timeline: messages, tool calls, files touched, where a human approved. | Shows AI-assisted engineering (Claude Code / Codex workflow) honestly, without a live API key. | Medium. Needs a real, sanitised recording from your work. Clearly labelled "replay". |
| L4 | **Request anatomy** (later) | Send a request to a mock API and inspect each hop (DNS → TLS → load balancer → app → DB) with timing. | Good teaching piece. | High, but lower priority; overlaps L1. |

Recommendation: ship **L1** in version 1, **L2** next, **L3** when a suitable recording exists. Each experiment must work by keyboard and have a text transcript of what it shows.

### 04 · Path (revision history)
Career as **revisions of the same part**. A revision table (Rev A–E) sits beside a drawing of the object that **gains detail with each revision**: Rev A is a rough outline, Rev E the full assembly. Scrolling through the table redraws the object for that revision.

| Rev | Years | Role · Organisation | Change note (from the current site; to confirm) |
| --- | --- | --- | --- |
| A | 2019 | Mobile App Developer · Skynue Sdn Bhd | Android and cross-platform apps |
| B | 2020–2022 | Assistant Executive Officer, IT · Lembaga Hasil Dalam Negeri | Government systems; network and 5G projects |
| C | 2022–2024 | Back End Developer · Applink Solutions | APIs for web and apps, database performance, mobile apps |
| D | 2024–2026 | Full Stack Developer · Murtadha Dakwah Center (MADAD) | Attendance app, hall and restaurant booking, admin panels |
| E | 2026–now | Software Developer · GEITNA Network Sdn Bhd | Clinic queue system, sales team system, online payments |

The brief mentions **OutSystems** as earlier experience; where it belongs in this table is an open question (doc 10).
Each revision also lists "learned" items (skills that entered the drawing), which makes growth visible without inventing metrics.

### 05 · Contact (title block)
A full-width **title block**, the box in the corner of every drawing, enlarged: Drawn by **Muhammad Syafiq** · Role · Location (Sungai Petani, Kedah, Malaysia) · Languages · Email · GitHub · LinkedIn · **Request résumé** · Date. Plain links, large hit areas, no form (a form needs a backend or third-party service; see doc 04).
Résumé: keep the current "request it" model (no public PDF), or publish one. Decision D7.

## 3. Transitions

| Transition | Behaviour | Duration |
| --- | --- | --- |
| Arrival → Core | Scroll-linked; the object lifts and separates. | Scrubbed |
| Core → drawn view | Material → line crossfade (shader uniform), ground colour crossfade. | Scrubbed over about 0.5 screen |
| Page → page (e.g. register row → project sheet) | View Transitions API: the row's specimen frame morphs into the sheet's hero; text cross-fades. Plain navigation where unsupported. | 350–500 ms |
| Within lab | Step changes ease along the flow path. | 250–400 ms |
| Reduced motion | All of the above become instant cuts or 150 ms opacity fades. | ≤ 150 ms |

Native scrolling is kept. No scroll-jacking and no smooth-scroll library by default (doc 05 explains why).

## 4. Navigation
- **Top bar:** origin mark (home) left; `01 Core · 02 Work · 03 Lab · 04 Path · 05 Contact` right, plus `Résumé`. On phones: mark left, a `Menu` button right that opens a full-screen index in the drawn style.
- **Section indicator:** a small mono readout of the current section and scroll coordinate (`02 · WORK · Y 0.418`) in the corner. Decorative, so it is `aria-hidden`; the real state is in the nav's `aria-current`.
- **Keyboard:** skip link to content; `Tab` order follows reading order; in Core, arrow keys move between parts when the part index has focus; `Esc` closes overlays.
- **Deep links:** every section, part, project and experiment has a URL (`/#core`, `/core#part-04`, `/work/maigambar`, `/lab/payment`).

## 5. Responsive behaviour

| Width | Arrival | Core | Work | Lab |
| --- | --- | --- | --- | --- |
| ≥ 1200 | Object right, headline left | Pinned sequence, panel beside the object | Register table + margin preview | Full interactive |
| 768–1199 | Object right, smaller | Pinned, panel below the object | Register, preview inline on expand | Full |
| < 768 | Object above headline, 60 % width, lower quality tier | Not pinned: each part is a block with a small rendered still or a short canvas; BOM at the end | Register as stacked rows; tap to expand | Simplified layout; L2 offers "open on desktop" for the SQL console |

Touch: no hover-only content; tap targets ≥ 44 px; the canvas never captures vertical swipes (`touch-action: pan-y`).

## 6. Accessibility in the experience
- The canvas is decorative (`aria-hidden`). Everything it shows is also in the DOM: part names, capabilities, links.
- Core sequence: an `ol` of parts with buttons; the 3D follows DOM state, not the other way round.
- Diagrams: SVG with `<title>`/`<desc>`, nodes are focusable, and a text alternative ("How it works, in words") sits below each diagram.
- Colour is never the only signal; focus rings use the accent and a 2 px offset.
- Full details and acceptance tests in doc 07.
