# 01 · Creative direction and art direction

> **Superseded (round 1).** You rejected this direction: the object felt generic, cold and not ambitious enough, and the drawing metaphor didn't fit. See [01b](01b-concept-round-2.md) for round 2. Kept for the record.

## 1. The concept: one part, fully documented

ORIGIN is a **precision-machined object**, a small assembly of six turned and cut parts on one shared axis, sitting in an
arched architectural niche under a single raking light. It is not a robot, a brain, a planet or a crystal. It is
deliberately the kind of thing an engineer would make: exact, a little mysterious, clearly built.

The website is that object's **documentation set**. Every engineering drawing set has the same parts, and the site borrows them
directly, which gives each section a reason to exist and a shared visual grammar:

| Drawing-set element | Site section | What it holds |
| --- | --- | --- |
| Rendered view | **00 · Origin** (arrival) | The part in its niche. Name, one line, the way in. |
| Exploded assembly + bill of materials | **01 · Core** | The six parts separate; each is a capability with linked evidence. |
| Sheets of the set (drawing register) | **02 · Work** | One sheet per project: title block, system diagram, decisions, outcome. |
| Test bench | **03 · Lab** | Working experiments that show how systems behave. |
| Revision history | **04 · Path** | Career as revisions of the same part, Rev A → Rev E. |
| Title block | **05 · Contact** | Name, role, location, links, résumé request, "drawn by / checked by". |

The six parts of the object (from base to tip) and what they stand for:

| Part | Form | Capability | Evidence it links to |
| --- | --- | --- | --- |
| 01 Base plate | Wide turned disc, chamfered | **Engineering**: fundamentals, PHP/Laravel, backend + frontend | Projects, stack |
| 02 Toothed ring | Gear ring | **Systems and integration**: APIs, payment gateways (ToyyibPay, Billplz, Stripe, CHIP) | Payment lab, project integrations |
| 03 Stacked collar | Grooved ring stack | **Data and architecture**: PostgreSQL, MySQL, schema design | Schema lab, architecture diagrams |
| 04 Core | Dark lacquered sphere with an orange equator | **Intelligence and AI**: AI features, Claude Code/Codex workflow, agents, local AI | Agent lab, AI projects |
| 05 Orbit ring | Thin brass ring, tilted | **Experimentation**: side projects and prototypes | Lab, experiments |
| 06 Spindle | Turned spike | **Future vision**: what is next | A short honest statement, no inflated claims |

Why this concept is stronger than a generic "exploding gadget":

- **It is literal and explainable.** "Origin" (the CAD point everything is built from), "assembly", "revision" and "title block" are real engineering ideas, so the metaphor holds in every section instead of fading after the hero.
- **It gives the information layer a style:** dimension lines, leader callouts, section hatching, revision tables. These are functional graphics, not ornament.
- **It is achievable at high quality.** Machined, lathe-turned forms can be made with scripted geometry and look excellent under good light. Organic sculpture or characters would need an artist we do not have (see doc 06).
- **It scales down gracefully.** Without WebGL, the same object exists as an SVG line drawing, the "drawn" view, which is on-concept rather than a broken fallback.

## 2. Three directions studied

All three studies use the same six-part object and the same copy and layout, so they compare art direction only.
Source: [`studies/direction-studies.html`](studies/direction-studies.html). Screenshots: `studies/img/`.

### Study A · Machined Origin
Dark warm graphite space, an arched niche cut into a wall, a turned plinth, physically based metal and lacquer, one
warm key light, a cool rim, a soft glow behind the niche. Serif display type.

![Study A](studies/img/study-a-desk.webp)
![Study A exploded](studies/img/study-a-exploded-desk.webp)

### Study B · Drafting Table
Warm paper, black ink, orthographic (isometric) projection, hidden lines dashed, a faint grid, blue-ink origin axes.
No lighting at all: line only.

![Study B exploded](studies/img/study-b-exploded-desk.webp)

### Study C · Signal Strata
Near-black, the object rebuilt as thousands of thin instanced bars ("the object as data"), acid-green core, grotesk type.

![Study C](studies/img/study-c-desk.webp)

### Evaluation (1–5, by the author, from the rendered studies)

| Criterion | A · Machined | B · Drafting | C · Signal |
| --- | --- | --- | --- |
| Originality | 4: niche + machined part is uncommon in developer portfolios | 4: real drafting conventions in 3D are rare | 2: reads like a familiar generative-art / music-visualiser look |
| Visual quality | 5: light and materials carry it immediately | 4: crisp and elegant, but less emotional | 3: busy; aliasing on thin bars |
| Professional credibility | 4 | 5: engineering made visible | 2: style dominates content |
| Technical feasibility | 4: needs shadow, environment map and model work | 5: cheapest to render, trivial on phones | 4 |
| Performance | 3: heaviest; needs quality tiers | 5 | 3: thousands of instances, overdraw |
| Fit with ORIGIN | 5: the "origin object" | 5: the "documentation" | 2: loses the made-by-hand quality |
| Readability of long content | 2: dark, cinematic | 5: paper is built for reading | 2 |

### Recommendation: A and B as one system, "Rendered & Drawn"

A and B are not two styles; they are **two view modes of the same model**, exactly like the shaded and wireframe views in CAD software.

- **Rendered view (A)** owns the moments of wonder: the arrival, the assembly turning in the Core section, a project's hero.
- **Drawn view (B)** owns understanding: project sheets, diagrams, the lab, the revision history, and the no-WebGL fallback.
- **The signature transition** is the view switch: light drains from the object and its edges are inked in, the background turns from graphite to paper, and the page becomes a document. It happens at the point where the visitor moves from "who is this?" to "show me".

Study C is rejected: it is the most likely to read as generic, and it fights the content.

Improvements already identified from the studies, to carry into Phase 2:
- Exploded labels must attach to their part with real leader lines and not float in a column; spacing must keep the whole assembly in frame on 16:10 screens.
- The core's emissive glow must stay almost invisible (it turned muddy red in the first pass). The orange equator line is the only accent in the render.
- On phones the object should sit above the headline, smaller, and must not run behind body text (study A mobile shows overlap).
- Drawn view needs proper silhouette lines for curved parts (fixed in the study by drawing section circles; production should use a silhouette/outline pass or authored line geometry).

## 3. Visual identity

### Logo / mark
The **origin mark**: a small circle with four ticks (crosshair at `0,0,0`), followed by the wordmark `ORIGIN` in wide-tracked
capitals. It doubles as the favicon, the cursor focus indicator in the lab and the loading indicator (the ticks draw in).
Personal name appears in full in the title block and metadata: **Muhammad Syafiq** (confirm the preferred form, doc 10).

### Typography (all SIL Open Font License, free, self-hosted)

| Role | Face | Use |
| --- | --- | --- |
| Display | **Instrument Serif** (regular + italic) | Section titles, the arrival headline, project names. Large sizes only (≥ 40 px). |
| Text and UI | **Inter Tight** (400/500/600) | Body, navigation labels, buttons. Body at 17–18 px, line-height 1.5, 60–72 characters per line. |
| Technical | **JetBrains Mono** (400/500) | Coordinates, part numbers, table data, code, annotations. Upper-case labels at 11–12 px with 0.06 em tracking. |

Rules: three families, never more. No gradient text, no outline text, no letter-by-letter "glitch" or scramble effects. Display text may be revealed by line (mask), once, on entry.
Optional upgrade (paid, not required): a commercial grotesk such as Söhne (Klim) for text; see doc 05.

### Colour

Two grounds that mirror the two views, one accent each, everything else neutral.

| Token | Rendered (dark) | Drawn (paper) | Use |
| --- | --- | --- | --- |
| `--ground` | `#0D0D0C` graphite | `#EBE7DD` drafting paper | Page background |
| `--ink` | `#E8E3D8` bone | `#1B1A17` ink | Text, lines |
| `--ink-dim` | `#8B867C` | `#6F6A5F` | Secondary text (meets 4.5:1 on its ground; verify in Phase 1) |
| `--rule` | bone at 18 % | ink at 22 % | Hairlines, grids |
| `--accent` | `#FF5B1F` signal orange | `#2347D6` blue ink (drafting pencil) | Part numbers, the origin axes, focus rings, one call to action per screen |

Accent budget: at most one accented element per viewport plus focus rings. No neon, no glows on UI, no gradients except
the physical light falloff inside the 3D scene.

### Lighting and materials (rendered view)
- **One story light:** a warm key light raking from the upper left, like late sun through a high window. A cool rim light from behind right separates the object from the wall. A faint warm glow inside the niche gives depth.
- **Materials:** dark anodised steel (rough 0.45), brushed steel (0.3), brass for the orbit ring, black lacquer with clear coat for the core. Subtle machining marks (concentric anisotropic roughness) are a Phase 2 detail.
- **Architecture:** matte plaster-like walls, a turned plinth, fog for depth. No reflective floors, no light rays, no bloom on UI.
- **Time-of-day echo** (optional, from the current site's desk lamp idea): the key light's angle and warmth follow the visitor's local time, subtly.

### Drawing language (drawn view)
- Line weights: 1.0 for visible edges, 0.5 dashed for hidden lines, 0.5 for dimensions and leaders, 1.5 for section outlines.
- Section hatching at 45°, used only where something is cut open (the Core cross-section, architecture diagrams).
- Annotations: mono labels, part numbers in accent, leader lines with a dot terminal.
- Diagrams in project sheets follow the same weights, so a system architecture diagram and the object drawing look like they came from the same drawing office.

## 4. Composition and layout
- **12-column grid**, 40 px outer margin desktop, 22 px mobile; content max 1360 px. A **baseline unit of 8 px**.
- The arrival is **asymmetric**: headline lower left, object right of centre, coordinates lower right, a single hairline rule above a mono footer. This composition is the template for every section opener.
- Long-form pages (project sheets) use an editorial layout: a narrow text column (7 of 12 columns) beside a margin column for annotations, specs and the title block.
- Section numbering `00–05` in mono is consistent across nav, headings and URLs.

## 5. Design rules (the checklist every screen is reviewed against)

1. Can this element be traced to the object or the drawing set? If not, remove it.
2. One accent per viewport. One display headline per viewport.
3. Animation must show assembly, flow, sequence or cause and effect, and finish in under 1.2 s (scroll-linked sequences excepted).
4. No text over busy 3D. Text sits on the ground colour or on a solid panel.
5. Every number shown is real and sourced. Placeholder metrics are forbidden, even in drafts.
6. Hover is never the only way to reveal information (touch and keyboard parity).
7. Every interactive element has a visible focus state in the accent colour.

## 6. What to avoid (and the specific temptations in this concept)

Generic: neon, gradient blobs, glassmorphism, glowing borders, particle fields, random floating shapes, pill buttons everywhere,
card grids for everything, fake terminals, typing effects, scramble text, cursor trails, AI-generated illustration.

Specific to ORIGIN:
- **Over-explaining the metaphor.** No "Part 03: Data!" sci-fi voiceover. The labels are short and factual; the drawing conventions speak for themselves.
- **Cosplaying CAD.** No fake toolbars, fake menus or fake layer panels. Drafting conventions yes, software chrome no.
- **Over-animating the explode.** The assembly separates once, smoothly, along its axis. No spinning, bouncing or orbiting parts.
- **Sci-fi HUD.** Coordinates and annotations stay calm and few. No scanlines, no hex grids, no "SYSTEM ONLINE".
- **Gold-and-black luxury cliché.** Brass is one ring, not a theme.

## 7. References (from prior knowledge, not re-opened in this session)

Used to calibrate quality, not to copy:
- **Engineering drawing conventions** (ISO 128 line types, title blocks, revision tables): the main source of the information language.
- **Product visualisation** in the tradition of industrial-design studios and camera/watch makers' exploded diagrams: restraint, light, material honesty.
- **Architectural photography and visualisation** of single-light interiors (Tadao Ando-style concrete and light; museum plinths): the niche and the raking light.
- **Editorial design**: Swiss grid, generous margins, serif display with grotesk text.
- **Interactive portfolios known for craft**, such as Bruno Simon's driveable portfolio (game-like exploration) and studios like Lusion and Active Theory (lighting and transition quality). These set the bar for polish; ORIGIN deliberately takes a quieter, documentation-led route instead of a game world.

A live moodboard pass (opening and screenshotting current Awwwards / FWA winners) can be done at the start of Phase 1 if you want it; it was not done here.
