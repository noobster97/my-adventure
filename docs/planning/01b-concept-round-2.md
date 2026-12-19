# 01b · Concept exploration, round 2

Status: **superseded by [01c](01c-origin-machine.md).** You said it lost the brief (the reassembling object, the API lab) and the design wasn't good enough.

## 1. What round 1 taught us (your feedback)

| You said | So round 2… |
| --- | --- |
| The object felt generic | …uses places and things with a story (a landscape, a market, a seed), not an abstract sculpture. |
| Too cold / corporate | …is warm, personal and rooted in where you are: Kedah, Malaysia. |
| Not ambitious enough | …builds whole worlds you move through, not one object on a plinth. |
| The engineering-drawing metaphor isn't you | …drops CAD, drafting and technical-drawing language entirely. |
| Wanted: explorable world, living system, cinematic journey, workshop | Each concept covers several of these; the recommendation combines them. |
| Mood: **bold and colourful** | Saturated, confident palettes; display type is **Bricolage Grotesque** (heavy, characterful; free under the OFL). |
| Rates and freelance must stay (D2), equal audiences (D3) | Every concept has a **Services** place and two clear calls to action on the first screen: *Hire me as an engineer* / *Start a project*. |

## 2. The three concepts

Working study: [`studies/concept-studies-r2.html`](studies/concept-studies-r2.html) (`?c=1`, `?c=2`, `?c=3`). Same headline, nav and buttons in all three, so only the world differs.

### Concept 1 · Origin Island: an explorable world
A small floating island in an apricot sky, low-poly and flat-shaded, shaped like home: **paddy terraces** on the east side,
a mountain that nods to **Gunung Jerai**, forest and a sandy shore. Every section is a place:

- **Work** is a little town, one building per project.
- **Lab** is a domed workshop with a chimney.
- **Services & rates** is a market stall by the river.
- **Path** is a road from the shore (2019) up the mountain (now), with a flag for each year.
- **Contact** is a lighthouse.

Click a place and the camera flies there; the content opens beside it.

![Concept 1](studies/img/r2-c1-desk.webp)

### Concept 2 · Pasar Malam: a night market of things I built
You arrive at the entrance of a **night market lane**: striped canopies, strings of warm bulbs, shophouses with lit windows, a full moon.
Each stall is a section (*Work, Lab, Rates, Path, Contact*), and some stalls are flagship products (*MaiGambar*, *maispend*).
Walking down the lane is the scroll journey. The rate card is literally a stall menu, which makes the freelance side natural, not bolted on.

![Concept 2](studies/img/r2-c2-desk.webp)

### Concept 3 · Seedbed: a living system that grows
A single seed ("everything begins with an idea") grows into a branching, riso-print-coloured structure as the page loads.
Each branch is a capability (*Systems, Payments, AI, Mobile, SaaS, Data*); the buds are the projects and tools.
The structure is **generated from your content data**, so it literally grows when you add a project.

![Concept 3](studies/img/r2-c3-desk.webp)

## 3. Evaluation (1–5, from the rendered studies)

| Criterion | 1 · Island | 2 · Pasar Malam | 3 · Seedbed |
| --- | --- | --- | --- |
| Originality | 3: stylised island dioramas exist; the Kedah landscape and growth mechanic make it ours | **5**: no developer portfolio we know of uses a Malaysian night market | 4 |
| Personal and warm | **5**: your home landscape | **5**: very Malaysian, very human | 3: more abstract |
| Ambition / immersion | **5**: a world to explore | 4: a lane to walk down | 3: one structure |
| Explorable world | **5** | 3: mostly linear | 1 |
| Living system | 3 | 2 | **5** |
| Cinematic journey | **5**: camera flights between places | **5**: walking the lane | 3 |
| Workshop / studio | 4: the Lab dome | 3: a Lab stall | 1 |
| Freelance / services fit | 4: the market stall | **5**: the whole metaphor is commerce | 2 |
| Professional credibility | 4 | 3: risk of feeling like a theme park if overdone | 4 |
| Readability of content | 4: bright daylight UI | 3: dark scene needs care behind text | **5** |
| Performance | **5**: flat-shaded vertex colours, no textures, cheap on phones | 3: many lights and emissive signs at night | 4 |
| Risk of looking generic | Medium | Low | Medium |

## 4. Recommendation: **Origin Island, a world that grows from one idea**

Concept 1 is the backbone because it scores highest on what you asked for most: an explorable world with cinematic movement and a workshop, personal to you, and the cheapest to run well on phones.
It absorbs the best of the other two, so the result is one world, not three styles:

1. **From Seedbed: the opening and the living system.** The site opens on a single seed falling into a sea of clouds. Land unfolds from it: terraces fill with water and turn green, the mountain rises, buildings grow, the road draws itself from 2019 to now (about 4–6 s, skippable, and instant with reduced motion). The island is **generated from your content**: each project adds a building, each year extends the road, each lab experiment adds a light in the workshop. Adding a project literally grows the island.
2. **From Pasar Malam: night time and the market.** The sky follows the visitor's local clock. At night, the riverside **Services** stall becomes a small pasar malam: canopies light up, bulbs glow, and the rate card is its menu. The atmosphere of concept 2 lives on, within one coherent world.
3. **Everything else stays daylight-bright and readable.** Content opens in solid, well-set panels beside the place you visited. Text never sits over busy 3D.

### How the sections map

| Place on the island | Section | What happens there |
| --- | --- | --- |
| The seed (opening) | **Origin** | Name, one line, two paths: *Hire me as an engineer* / *Start a project*. |
| The town | **Work** | Each building is a project; click it to open its case study (problem, my role, stack, how it works, decisions, results). Live products have lit windows. |
| The workshop dome | **Lab** | Working experiments: how an online payment really flows (ToyyibPay, Billplz, Stripe, CHIP-style), a real PostgreSQL schema to explore, an AI agent run replay. |
| The market stall (a pasar malam at night) | **Services** | Packages, rates, instant estimate, downloadable rate card: rebuilt from your existing `data/rate-card.json`. |
| The road up the mountain | **Path** | Your career year by year, a flag per role; the higher you go, the more the view opens. |
| The lighthouse | **Contact** | WhatsApp, email, LinkedIn, GitHub, résumé request. |

### Ways to move
- **Click or tap a place:** a cinematic camera flight to it (≈1.2 s), content opens beside it. This is the main way, and it is fully keyboard accessible (each place is a real link in the page).
- **Drag to orbit** a little, scroll to zoom within limits. No free-roaming character or vehicle in v1: that is where an island portfolio would start to resemble existing well-known ones, and it adds scope without adding information.
- **Fast path:** the nav (*Work · Lab · Services · Path · Contact*) and a plain list view of everything, always one click away.
- **Without 3D:** a beautiful illustrated still of the island (rendered from the same scene) with the places as links; all content is normal HTML pages.

### Why not the others alone
- **Pasar Malam alone** is the most original idea, but it is a linear lane at night: harder to read, heavier on phones, and it risks becoming a theme park. Its best part (night market + services) is kept.
- **Seedbed alone** is elegant and data-driven, but abstract and not explorable. Its best part (growing from content) becomes the island's opening and logic.

### Guarding against "generic island"
- Specific to you: Kedah paddy terraces, Gunung Jerai, shophouses, pasar malam: no generic fantasy island elements (no castles, no pirate ships, no floating crystals).
- One bold palette: apricot sky, paddy greens, terracotta, cobalt, cream, with a small set of roof colours as accents. No gradients beyond atmospheric fog, no neon.
- A **custom art pass** in Phase 2: hand-tuned colour by height, soft painterly fog, gentle wind on the paddy, birds; and a deliberate camera composition for each place, like film shots.
- No driving, no character controller, no physics playground.

## 5. What this changes in the other documents (once you approve)

| Doc | Change |
| --- | --- |
| 01 Creative direction | Replaced by this concept: new palette, Bricolage Grotesque + Inter Tight + JetBrains Mono, low-poly flat-shaded rules, day/night lighting. |
| 02 Experience | Journey becomes place-based (camera flights + panels) instead of a scroll-scrubbed explode; Services becomes a first-class section. |
| 03 Information architecture | Adds `/services` (rate card) as primary; projects gain a `building` block (size, roof colour, lot) so the island can be generated. |
| 04 / 05 Technical | Same stack (Astro, Three.js, GSAP, static on GitHub Pages). Terrain and buildings generated in code from content; no heavy textures. |
| 06 3D assets | Much less modelling: the island is procedural and low-poly; a few hand-made props (lighthouse, workshop, stall, shophouses). |
| 07 Performance | Better than round 1: flat shading and vertex colours suit phones; the night market's lights are the main cost and get a mobile budget. |
| 08 Deployment | Unchanged; URL stays `noobster97.github.io/my-adventure/` (D4). |
| 09 Roadmap | Phase 2 becomes "island + growth intro", Phase 3 "places and camera flights"; services rebuilt in Phase 4. |
