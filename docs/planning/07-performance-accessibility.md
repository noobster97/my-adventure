# 07 · Performance and accessibility strategy

## 1. Performance budgets

| Metric | Target | Measured by |
| --- | --- | --- |
| LCP (mobile, simulated 4G, mid-tier device) | ≤ 2.5 s | Lighthouse CI |
| CLS | ≤ 0.05 | Lighthouse CI |
| INP | ≤ 200 ms | Lighthouse / manual trace |
| Lighthouse Performance (mobile) | ≥ 90 on `/`, `/work`, a project sheet | Lighthouse CI on every PR |
| Critical path (HTML + CSS + fonts) | ≤ 150 KB transferred | CI size check |
| Layer 1 JS | ≤ 15 KB gz | Bundle report |
| Scene JS (three.js tree-shaken + scene code + GSAP) | ≤ 220 KB gz, lazy | Bundle report |
| 3D payload, full tier | ≤ 1 MB (hard limit 1.5 MB) | CI size check |
| Frame rate | 60 fps mid laptop; ≥ 30 fps mid Android with governor | Manual on real devices + in-page frame-time log |
| GPU memory | ≤ 150 MB | Spector.js / browser memory tools |

## 2. Loading strategy

1. **HTML first.** All content in server-rendered HTML; the arrival still image (`fetchpriority=high`, AVIF) and the headline paint immediately.
2. **Fonts:** 3 WOFF2 subsets preloaded (Latin only), `font-display: swap` with metric-matched fallbacks to avoid layout shift.
3. **After first paint / idle:** capability check → if tier ≥ Lite, dynamic `import()` of the scene chunk, then the GLB (Meshopt + KTX2).
4. **Scene fade-in** over the still at an identical camera angle. If loading takes longer than 6 s or fails, the still remains and nothing else changes.
5. **Islands** hydrate on `client:visible` (diagrams) or on explicit open (lab). PGlite (several MB) loads only after the visitor presses "Start database", with the size shown on the button.
6. **Videos** load only when their frame is visible and never on Save-Data or reduced motion.
7. **Caching:** hashed asset filenames (Astro does this), so the current manual `?v=` bump script is no longer needed.

## 3. Mobile strategy
- Default to the **Lite** tier on phones; promote to Full only if the frame-time probe passes.
- DPR capped at 1.5 on phones, 2 on desktop; the governor lowers it under load.
- No real-time shadows on Lite: a baked contact shadow is used instead.
- The Core sequence is not pinned on phones (doc 02 §5): fewer scroll-linked frames, less jank.
- `touch-action: pan-y` on the canvas; the canvas never blocks scrolling.
- Pause rendering when the tab is hidden or the canvas is off-screen.

## 4. Fallback matrix

| Situation | Behaviour | Test |
| --- | --- | --- |
| JavaScript disabled | Full content; drawn-view SVGs; nav works (real links) | Playwright with JS off |
| WebGL unavailable | Still tier: stills + SVGs, no errors | Playwright with WebGL blocked |
| Weak GPU | Lite tier, then governor steps down | Throttled CPU/GPU run + real device |
| Reduced motion | No pinning, no scrubbing, no idle rotation; instant view changes; stills used | Playwright `reducedMotion: 'reduce'` |
| Save-Data / slow 2G | Still tier, no videos | Emulated network + header |
| Model fails to load | Still remains; console warning in dev only | Block `origin.glb` in a test |
| Old browser without View Transitions | Normal navigation | Feature-detected |

## 5. Accessibility requirements (WCAG 2.2 AA)

- **Semantics:** one `h1` per page, logical headings, landmarks (`header`, `nav`, `main`, `footer`), lists for registers and revisions, `table` for the BOM and revision table.
- **Keyboard:** everything operable by keyboard; visible focus (accent, 2 px, offset); skip link; no keyboard traps; logical order.
- **Canvas:** `aria-hidden="true"`; every piece of information it shows also exists in the DOM.
- **Diagrams and lab:** SVG with `role="img"` + `<title>`/`<desc>` for static diagrams; interactive nodes as buttons; live region announcing each step in lab simulations; a written transcript for each experiment.
- **Contrast:** body text ≥ 4.5:1, large text ≥ 3:1, both themes; the dim ink colours are verified in Phase 1 and adjusted if they fail.
- **Motion:** respect `prefers-reduced-motion`; on-site "Reduce motion" toggle persisted in `localStorage`; nothing flashes more than 3 times per second.
- **Media:** videos are muted and decorative previews, with an equivalent text description; controls if any audio is ever added.
- **Text:** resizes to 200 % without loss; reflow at 320 px wide; no text in images.
- **Language:** `lang="en"` (plus `lang="ms"` on any Malay text).

## 6. SEO

- Real URLs for every project, experiment and section (no hash routing), canonical tags, `sitemap.xml`, `robots.txt`.
- Per-page `title`, meta description, Open Graph and Twitter images generated at build time.
- Structured data: `Person` (name, job title, location, sameAs GitHub/LinkedIn) on home; `CreativeWork`/`SoftwareApplication` on project sheets; `BreadcrumbList`.
- Content is in the HTML, so crawlers see all text without running WebGL.
- Keep the old URL's ranking: redirect old hash links client-side; keep the same domain unless decision D4 changes it (in which case the old site gets a notice and canonical links to the new domain).

## 7. Error handling
- Scene boot wrapped in a guard: any error → Still tier + one `console.warn` in development; no error UI for visitors.
- WebGL context loss: listen for `webglcontextlost`, show the still, try to restore once.
- Island failures are contained to the island, which shows a short "This experiment could not start" message with the transcript link.
- Acceptance: **zero console errors** on every page in Chrome, Safari and Firefox during the e2e run.
