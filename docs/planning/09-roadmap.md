# 09 · Implementation roadmap

Work proceeds in phases. Each phase ends with a **gate**: a review against its acceptance criteria and, for visual phases,
your sign-off on screenshots or a preview link before the next phase starts. Effort is estimated in working sessions
(one focused agent session plus your review), not calendar dates, because the pace depends on content arriving.

## Phase 0 · Content and approvals (you, with support)
- Answer decisions D1–D10 (doc 10).
- Provide the content checklist (doc 10 §3): confirmed facts, project details, screenshots, links, résumé text.
- **Gate:** decisions recorded in doc 10; flagship projects' content complete enough to write their sheets.

## Phase 1 · Foundation: the site works without any 3D (2–3 sessions)

> **Status (18 Dec 2026): approved by you.** In `site/`. All 15 pages (home, core, work + 8 project pages, lab, services, path, contact, 404) work as static HTML in the Powder & Peach design, with the instrument as a still image. `npm test` passes on desktop, phone and with JavaScript off, plus an axe accessibility scan with no violations. Home page critical path ≈ 60 KB (HTML + CSS + fonts). Unconfirmed claims are hidden by the content model; `npm run check:content` lists what is still to write. Not yet done in this phase: a preview link (needs a Pages source switch or a preview host; see doc 08), Lighthouse CI in GitHub Actions.

- Astro + TypeScript scaffold, `base`/`site` config, GitHub Actions deploy to a preview.
- Design tokens (both views), type scale, grid, self-hosted fonts.
- Content collections + schemas (projects, parts, experience, lab, site), with the `verified` rule.
- Pages: home (static), `/core` (BOM), `/work`, one project sheet template, `/path`, `/contact`, `/404`.
- Drawing components: TitleBlock, Leader, Dimension, ArchitectureDiagram (SVG from data), RevisionTable, Register.
- SEO basics, sitemap, OG image template, hash-link redirects.
- Tests: Playwright smoke, axe, Lighthouse CI.
- **Gate:** the full site is usable and good-looking with JS off. Lighthouse ≥ 95 perf, 100 a11y, 100 SEO. You approve the typography and layout.

## Phase 2 · The ORIGIN part and arrival (3–4 sessions)

> **Status (18 Dec 2026): approved by you after trying the preview.** The live SYAFIQ MS-06 is on the home page.
> - Built procedurally in code (no 3D model file), identical to the approved study; the Blender pipeline in doc 06 is not needed for this design.
> - Loads after first paint, only on capable devices (`src/scene/capability.ts`): full quality on desktops, lighter (smaller shadows, lower resolution) on phones and low-memory devices; still image for reduced motion, Data Saver, no WebGL 2, a failed download or a lost GPU context.
> - The canvas uses the exact camera and crop the still was rendered from, so the swap from still to live has no visible jump (checked by overlaying both).
> - Interactions: the instrument tilts slightly with the cursor; keys press down and label themselves on hover and open their page on click; the parts open their Core entry; the idea sinks into its well, the screen answers and traces light up Integration → Data → Intelligence. A real "Press the idea" button gives keyboard and screen-reader users the same moment, with a status message.
> - Renders only while something moves, and pauses off-screen or in a background tab.
> - 3D download: 147 KB gzipped (budget 220 KB). The area lights from the study were swapped for directional lights to fit the budget; the look was re-checked.
> - Tests added: live scene with no console errors, keyboard idea, `?scene=off`, reduced motion, blocked download keeps the still.
> - Still to do (needs you): try it on your own phone and laptop. Frame rates on real devices cannot be measured in this environment.

- Profiles JSON → Blender script → GLB with named parts and line geometry → optimisation pipeline → stills.
- Scene: stage, lighting, materials, room, capability tiers, governor, still → canvas handoff.
- Arrival interactions: cursor/tilt parallax, hover readout, click to Core.
- Real-device test: a mid-range Android phone and an iPhone (you will need to open a preview link and report, or share a screen recording).
- **Gate:** side-by-side review of screenshots/video against study A; frame-rate and payload budgets met; you approve the look.

## Phase 3 · Core: assembly, explode, view switch (2–3 sessions)

> **Status (18 Dec 2026): approved by you.** The Core page pins the live instrument (exploded, matching its still) beside the six parts. Reading a part selects it: the top plate fades to a ghost, the part lifts in place and its slot glows peach; the list marks it with a peach line. "Put it back together" / "Take it apart" toggles the assembly (keyboard accessible, `aria-pressed`). Clearances were worked out so no part ever touches another layer. Scroll position is read with an IntersectionObserver instead of GSAP (no extra dependency; GSAP stays available if a later phase needs scrubbed timelines). The rendered → drawn view switch from round 1 no longer applies to the approved design. Reduced motion and no-WebGL keep the exploded still and the full list. Tests: live Core scene without errors, scrolling selects a part, keyboard toggle.
- GSAP master timeline, pinning, part stepping, DOM labels with leader lines, the rendered → drawn shader transition, BOM end state.
- Reduced-motion and mobile variants.
- **Gate:** the sequence is smooth at 60 fps on desktop and passes the reduced-motion and keyboard tests; you approve the transition.

## Phase 4 · Work (2–3 sessions, plus content)

> **Status (18 Dec 2026): structure built; waiting on your project content.** Each project page shows the live instrument reconfigured for that project: the screen shows the real product (first screenshot), the parts it uses are outlined in peach and joined by a lit trace, with a caption naming them. Pages cross-fade with native view transitions where supported (none under reduced motion). The case-study sections (role, problem, how it works, decisions, results) are built and appear automatically as soon as the content file has them; unconfirmed results stay hidden. Test added for a project page. **Blocked on content** for the flagship case studies (doc 10 §3).
- Register with specimen previews; sheet layout; DecisionLog; interactive architecture diagrams (play one request).
- Write 3 flagship sheets with you; the rest as short register entries.
- View Transitions between register and sheet.
- **Gate:** a technical reader can find architecture + decisions for each flagship in under two clicks; every outcome is verified.

## Phase 5 · Path (1–2 sessions)

> **Status (18 Dec 2026): approved by you.** The Path page has the live instrument, a year slider and year buttons (2019 → now). Each year shows the role on the instrument's screen; the parts added up to that year sit in their slots, later parts are blank covers (their controls sink into the insert, never above it). Which part arrived when is read from each role's work and marked in `experience.yaml` for you to confirm; OutSystems still to place. Keyboard: the slider takes arrow, Home and End keys. Tests: buttons and slider change the role.
- Revision table + progressively detailed drawing per revision (SVG, animated with reduced-motion alternative).
- **Gate:** content confirmed by you; accessible as a plain table.

## Phase 6 · Lab (2–4 sessions)

> **Status (18 Dec 2026): experiment 01 approved by you.** "Anatomy of a payment" at `/lab/payment/`: seven steps from Pay to paid, with four modes (normal, callback twice, closed tab, bad signature). Each step shows who talks to whom, a plain explanation, the request or query, and the order's state; the instrument's screen shows the same request and lights the route between customer, server, gateway and database. Built in plain TypeScript instead of Svelte (one widget did not justify a framework). Field names are marked as illustrative; nothing contacts a provider. Tests: every mode walks to the right end state by keyboard. Experiments 02 (Schema bench) and 03 (Agent replay) stay planned.
- L1 Anatomy of a payment (state machine, fault toggles, live region, transcript).
- L2 Schema bench with PGlite (on demand) if time allows in v1; otherwise v1.1.
- L3 Agent replay once a sanitised recording exists.
- **Gate:** each experiment works by keyboard, explains itself, and loads nothing until opened.

## Phase 7 · Contact, services, polish (1–2 sessions)

> **Second polish pass (18 Dec 2026), after your feedback "too much text, more creative visuals, motion and interaction":** the home page now shows instead of tells: six illustrated controls that animate on hover/tap (or when seen on touch screens), a swipeable project gallery with real screens and pointer tilt, prices that count up, a career line that draws itself; sections ease in on scroll. Project pages get a swipeable screenshot slider and a light pulse travelling along the instrument's lit traces (also on Lab steps and after "Press the idea"). Core shows each part's illustrated control, animated when selected. **The Lab is no longer on the home page** (your decision); the experiment stays on the Lab page, which now opens with a live animation of the payment flow. All motion is off under reduced motion; the accessibility scan checks settled pages.

> **Status (18 Dec 2026): first polish pass done.** Every page was screenshotted on desktop and phone and checked against the design rules. Changes: Contact now offers two clear paths (hiring an engineer / building something) instead of repeating the footer, and the footer is compact on that page; the Work list shows each project's screen as a thumbnail; Services has an instant estimate built from `data/rate-card.json` (one-off and monthly totals, "from" prices flagged, a ready WhatsApp message), replacing the estimate tool of the current site. Test added for the estimate's totals and message.
- Title block contact, résumé flow, `/services` (if kept), micro-interactions, the 404 page.
- Full design review against doc 01 §5 rules, screen by screen.

## Phase 8 · QA and launch (1–2 sessions)

> **Status (19 Dec 2026): ready to launch, waiting on your two steps.**
> - Link and asset crawl of the production build under `/my-adventure/`: 16 pages, nothing broken (`npm run check:links`, also run by the deploy workflow).
> - Lighthouse (mobile) on home, a project page, Core, Path and the payment lab: 100 / 100 / 100 / 100 (performance, accessibility, best practices, SEO); LCP 1.5–1.8 s, CLS ≤ 0.02. Measured without a GPU, so the still image was shown; devices without a GPU now always get the still (software renderer detected), and the 3D starts only when the page is idle.
> - Smoke tests: every page on desktop, phone, no JavaScript, axe accessibility, plus the 3D scenes, Path, Lab, the estimate and the old-link redirects.
> - Visitor stats: the Umami website ID from the old site; page views plus WhatsApp, email, résumé, outbound and instrument clicks; only on the live address.
> - Only Chromium is available here; Safari and Firefox are checked by you after launch.
> - `.github/workflows/deploy-site.yml` builds `site/`, checks links and publishes on every push to `main` that touches the site or the rate card.
>
> **Launch steps:** (1) you switch Settings → Pages → Source to "GitHub Actions"; (2) the branch is merged into `main`; (3) the workflow publishes; (4) we check the live URL. The old site's files stay in the repository (no longer served) and are tagged `legacy-v1` so the old version can be restored in one step.
- Cross-browser (Chrome, Safari, Firefox; iOS Safari; Android Chrome), tiers, fallbacks, link check on the public URL.
- Switch Pages source to Actions (you), domain setup (you, if D4 = C), merge, verify the live URL.
- **Gate:** launch checklist (below) fully green.

**Estimated total:** about 14–23 sessions for version 1, depending mainly on content and on how many lab experiments ship in v1.

## Dependencies

```
P0 content ──▶ P1 foundation ──▶ P2 part ──▶ P3 core
                     │                        │
                     ├──▶ P4 work (needs P0 project content)
                     ├──▶ P5 path
                     └──▶ P6 lab (independent of 3D)
P2–P6 ──▶ P7 polish ──▶ P8 launch
```
P4–P6 can run in parallel with P2–P3 once P1 is done, because the information layer never depends on the 3D.

## Testing strategy

| Level | What | When |
| --- | --- | --- |
| Static | TypeScript, `astro check`, content schemas (including `verified`) | Every commit |
| E2E | Playwright: navigation, every route 200, deep links, hash redirects, lab flows | Every PR |
| Fallbacks | JS off, WebGL blocked, reduced motion, Save-Data, model 404 | Every PR |
| Accessibility | axe on every page; manual keyboard pass and VoiceOver/NVDA spot checks per phase | Every PR + each gate |
| Visual | Screenshot snapshots of key states (arrival, exploded, drawn, sheet, lab) at 3 widths | Every PR (diff reviewed) |
| Performance | Lighthouse CI budgets; bundle and asset size checks; frame-time log on devices | Every PR + each visual gate |
| Production | Same e2e suite against the public URL after deploy | After each deploy |

## Acceptance criteria (quality gates from the brief, made measurable)

### Visual quality
- [ ] Every screen passes the 7 design rules in doc 01 §5 (review checklist signed off per page).
- [ ] Three type families only; type scale tokens only (no ad-hoc sizes in components).
- [ ] At most one accent element per viewport (checked on snapshots).
- [ ] Rendered view matches or exceeds study A in your side-by-side review.

### Interaction quality
- [ ] Every interactive control changes something visible and has a keyboard equivalent (e2e test per control).
- [ ] No animation longer than 1.2 s except scroll-linked sequences.
- [ ] No dropped transitions: page transitions complete or fall back cleanly (e2e).
- [ ] Reduced-motion mode has no scrubbing, pinning or idle motion (e2e).

### Engineering quality
- [ ] No unverified claims rendered (schema rule; build warning count = 0 at launch).
- [ ] No dependency beyond the approved list in doc 05 without a documented reason.
- [ ] Scene code has no imports from UI frameworks; islands have no imports from the scene.
- [ ] Adding a project requires only a content file and media (verified by adding a test fixture project).

### Production quality
- [ ] Lighthouse mobile: Performance ≥ 90, Accessibility 100, Best Practices ≥ 95, SEO 100 on `/`, `/work`, one sheet, one lab page.
- [ ] Zero console errors on all routes in Chrome, Safari, Firefox (e2e on the public URL).
- [ ] Zero 404 requests in the network log on all routes (public URL).
- [ ] Works at 320 px wide and at 200 % zoom.
- [ ] Full keyboard journey from arrival to contact.
- [ ] 3D payload ≤ 1 MB full tier; critical path ≤ 150 KB.
