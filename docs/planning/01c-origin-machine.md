# 01c · Round 3: The Origin Machine

Status: **palette chosen: B · Powder & Peach** (your choice, 18 Dec 2026). Applied to all six frames; awaiting final approval of the direction.

| | |
| --- | --- |
| ![Home](studies/img/v5b-arrival.webp) | ![Core](studies/img/v5b-core.webp) |
| ![Work](studies/img/v5b-work.webp) | ![Lab](studies/img/v5b-lab.webp) |
| ![Services](studies/img/v5b-services.webp) | ![Path](studies/img/v5b-path.webp) |

![Phone](studies/img/v5b-arrivalm.webp)

The logic board and shell also take the palette (slate `#56606B` with peach traces), so no colour sits outside the family.

## v5 · Soft palettes

Your feedback on v4: the colour combination wasn't nice; a portfolio needs **soft colours in a harmonious palette**.
Three soft palettes, each used across the page *and* the instrument's controls, so everything belongs to one family. Study: [`studies/origin-machine-v5.html`](studies/origin-machine-v5.html) with `?p=a|b|c` (and `?f=` for any frame).

| Palette | Ground | Text | Accent | Control colours |
| --- | --- | --- | --- | --- |
| **A · Sage & Clay** | sage `#DFE4D8` | `#2C2F2A` | clay `#C26A4A` | clay `#D98A6C`, dusty blue `#8AA4C2`, butter `#E8C886`, sage `#86B49B`, lavender `#B8ABD6` |
| **B · Powder & Peach** | powder blue `#DDE6EE` | `#26303B` | peach `#D9876B` | peach `#F0AB90`, slate `#7F98C0`, butter `#F2D696`, mint `#9DD1BB`, lilac `#C4B6E6` |
| **C · Blush & Stone** | blush `#F0E2DA` | `#3A2C28` | terracotta `#B8664E` | terracotta `#D48C74`, teal-grey `#7FA0A0`, honey `#E6C07C`, olive `#A6B58C`, mauve `#B9A0C4` |

![A · Sage & Clay](studies/img/v5a-arrival.webp)
![B · Powder & Peach](studies/img/v5b-arrival.webp)
![C · Blush & Stone](studies/img/v5c-arrival.webp)

All text meets contrast on its ground (dark ink on a light, soft ground). The chosen palette will be applied to all six frames.

---

# v4 (superseded by v5 colours; layout unchanged)


## v4 · SYAFIQ MS-06

### Your feedback on v3
The instrument was too small; it was still not premium enough; the page was too grey; and the layout and content needed changing: **use my name, Syafiq, as the title, not ORIGIN**, and change the headline and copy, the top nav, the bottom spec strips and where the text sits. Warmth should come from a **coloured backdrop**.

### What v4 changes
| You asked | v4 |
| --- | --- |
| Title | **SYAFIQ** is the wordmark; the instrument is the **SYAFIQ MS-06** (MS = Muhammad Syafiq) and its screen boots to *syafiq*. "ORIGIN" stays only as the project's working name. |
| Headline and copy | Home: **"Ideas in. Systems out."** with *"I'm Syafiq. I build the business systems, payment integrations and AI-assisted tools that real businesses run on."* Core: *"What I'm made of."* Lab: *"How a payment really works."* Services: *"Let's build yours."* Path: *"How I got here."* |
| Top nav | Plain text links with small index numbers; the current page gets a dot. No boxes. |
| Bottom strips | Replaced by one light detail row (small label + plain text): facts on Home, role/stack/flow on Work, the seven steps on Lab, starting prices on Services, the years on Path. |
| Where text sits | Centred above the instrument; the instrument is the hero in the middle. |
| Instrument too small | Roughly twice the size, centred, shot with a longer lens for a product-photo look. |
| Not premium | Warmer soft boxes, a rim light from behind, deeper contact shadows, and a lower product-shot angle. |
| Too grey | A rich warm **signal-orange backdrop** `#E8572C`; ink text; cream `#FFF1E2` as the highlight colour. |
| Layering logic | Leader lines are gone. **Numbered markers sit on the parts and a matching legend sits in the side margins**, numbered in reading order, so nothing ever crosses the instrument. |

| | |
| --- | --- |
| ![Arrival](studies/img/v4-arrival.webp) | ![Core](studies/img/v4-core.webp) |
| ![Work](studies/img/v4-work.webp) | ![Lab](studies/img/v4-lab.webp) |
| ![Services](studies/img/v4-services.webp) | ![Path](studies/img/v4-path.webp) |

![Phone](studies/img/v4-arrival-mobile.webp)

Study: [`studies/origin-machine-v4.html`](studies/origin-machine-v4.html) (`?f=arrival|core|work|lab|services|path`, ← / →; serve the repo over http).

---

# v3 (superseded by v4)


## v3 · ORIGIN MS-06, one precise instrument

### Your feedback on v2
- **Apply the logic: some parts were layered on top of others** (labels on the machine, pipes through modules, parts colliding).
- The machine was still not premium, and its design was not iconic: boxes sitting on a tray.
- The pages felt empty and plain, and not memorable enough.
- Reference: **Teenage Engineering**: iconic, minimal, colourful precision hardware. (The quality bar only: nothing is copied from any of their products.)

### What v3 changes
| Problem | v3 answer |
| --- | --- |
| Layering and collisions | **One strict grid.** The instrument is a slim slab with a 5 × 2 cell grid; every module lives in its own cell and nothing crosses another. **Each layer has its own height band** (shell, logic board inside the shell, module inserts, top plate), checked in code. A real collision found while building this (a board chip pushing through the screen) was fixed by that rule. **Flows run along traces engraved in the plate**, never through objects. **Labels sit in margin columns** left and right of the object, joined by elbow leader lines, so they never cover the instrument or the text column. |
| Not premium | Brushed aluminium top plate with machined holes, a graphite shell, soft-touch keys, a **knurled dial** with a glass cap, steel-ringed jacks, light-bar meters, faders, a glass lens, printed panel markings, soft studio light and contact shadows. |
| Not iconic | One recognisable silhouette: a flat instrument with a black screen and a row of six keys on the left and six coloured controls on the right. It has a name and model number: **ORIGIN MS-06** (*ideas in, systems out*). |
| Empty pages | A fine background grid; spec strips with **real numbers** (06 modules, building since 2019, 08 projects on this site, 04 payment gateways; real RM starting prices on Services); the project index 01–08 under Work; the seven payment steps as a strip under Lab; the career strip under Path. |
| Not memorable | **The instrument is the navigation.** Its six keys are *Core, Work, Lab, Services, Path, Contact*; the dial turns to the next project; the idea well starts the story; the screen shows the real product, the live request or the year; the front slot prints your estimate. You *play* the site. |

### The six frames
| | |
| --- | --- |
| ![Arrival](studies/img/v3-arrival.webp) | ![Core](studies/img/v3-core.webp) |
| ![Work](studies/img/v3-work.webp) | ![Lab](studies/img/v3-lab.webp) |
| ![Services](studies/img/v3-services.webp) | ![Path](studies/img/v3-path.webp) |

![Phone](studies/img/v3-arrival-mobile.webp)

- **Arrival:** the instrument at rest, the screen waiting for an idea. Labels: keys (navigate), the idea (press to start), the slot (what comes next).
- **Core:** a true **exploded view** along one axis: top plate, the module inserts, the logic board (**01 Engineering**: what everything runs on) and the shell. Six capabilities, each labelled in the margin.
- **Work:** the WORK key is lit, the screen shows the real MaiGambar product, and the traces light the path the project uses: booking page → API (Laravel, Stripe) → data (MySQL). Turn the dial for the next project.
- **Lab:** the LAB key is lit, the screen shows the actual callback request and how the server handles a duplicate, and a light pulse travels the trace from the gateway back to the server. The seven steps run along the bottom.
- **Services:** the estimate prints from the front slot; real starting prices from `data/rate-card.json` across the bottom.
- **Path:** the cells not yet earned are **blank aluminium covers** (empty until 2024, 2026); the screen shows the year.

Study: [`studies/origin-machine-v3.html`](studies/origin-machine-v3.html) (`?f=arrival|core|work|lab|services|path`, ← / →). Serve the repo over http to load the real screenshots.

### v3 design system
- **Studio:** page colour `#EBE9E4` with a fine 64 px grid; the 3D renders only the object and its shadow, so the page and the scene are one surface.
- **Object:** brushed aluminium, graphite, off-white keys. **Colour only on controls:** orange `#FF5A1F` (integration, the idea, the one UI accent), cobalt `#2F57E6` (data), sun `#FFB21F` (intelligence), mint `#26C48F` (experiments), lilac `#9D86F2` (next).
- **Type:** **Geist** 300 for headlines (light, large, tight) and Geist 400/500 for text; **Geist Mono** for labels, specs and the panel markings. Free (OFL).
- **UI:** outlined mono nav chips (the active one filled), text links, hairline rules, spec strips. No cards, no pill buttons, no gradients.
- **Layout rules (the logic):** text column on the left ≤ 440 px; the object fitted to the right half; labels only in the margin columns; nothing overlaps the object or the text.

### Still to improve in production
The screen and printed markings need higher resolution; label layout must also avoid other labels vertically on every viewport (it already spaces them); the mobile layout should show the keys row as the menu; real-time interactions (pressing keys, turning the dial, the idea rolling into the well) are still to be built.

---

# v2 (superseded by v3)


## v2 · What changed after your feedback

You kept the idea (a machine whose modules come apart and reassemble) and asked for changes to its look, colour, layout and every section:

| You asked for | v2 does |
| --- | --- |
| Machine: **more premium and realistic** | Anodised-aluminium modules, a powder-coated chassis with a **brushed** top plate, panel seams, vents, screws, **knurled** knob, real glass dome, clear acrylic tubes, soft-box lighting, soft shadows and ambient occlusion. A **display** on the machine shows real work. |
| Colours: **warm light studio** | One warm paper-coloured studio for the whole site. Colour lives only on the machine's modules, slightly deeper and more refined. No more per-section backgrounds. |
| Layout: **more refined, less heavy** | Light **Fraunces** serif headlines (with italic accents) instead of heavy blocky type. |
| **More cinematic, less text** | The machine is the hero on every screen; copy is one headline, one or two lines and two text links. |
| **Fewer boxes and cards** | No cards, chips or button boxes. Labels are hairline leader lines; navigation is plain text; the section index is six small dots. |
| **Different fonts** | Fraunces (display) + Geist (text) + Geist Mono (labels). All free (OFL). |
| Opening | Calmer and more confident: the machine idles, its screen reads *waiting for an idea*, two hairline labels show where the idea goes in and where *what comes next* comes out. |
| Work | The machine **reconfigures on its own chassis** into the project's architecture, and its screen shows the **real product** (MaiGambar screenshot from your repo). A plain-text project switcher replaces the carousel. |
| Lab | The flow runs **on the machine**; the actual HTTP request and the server's handling appear **on the machine's screen**. A fine step timeline replaces the step card. |
| Path / Services | Path is **one machine and a timeline you drag**: modules install themselves year by year, future modules wait as ghosts. Services prints the estimate on a paper ticket; real starting prices from `data/rate-card.json` sit beside it as plain text. |

Study: [`studies/origin-machine-v2.html`](studies/origin-machine-v2.html) (`?f=arrival|core|work|lab|services|path`, ← / →). It loads real screenshots from `/assets`, so open it through a local web server (e.g. `npx serve` or `python3 -m http.server` from the repo root), not straight from the file system.

| | |
| --- | --- |
| ![Arrival](studies/img/v2-arrival.webp) | ![Core](studies/img/v2-core.webp) |
| ![Work](studies/img/v2-work.webp) | ![Lab](studies/img/v2-lab.webp) |
| ![Services](studies/img/v2-services.webp) | ![Path](studies/img/v2-path.webp) |

![Phone](studies/img/v2-arrival-mobile.webp)

### v2 design system (replaces §6 below)
- **Studio:** warm paper `#E9E3D8` sweep, two soft boxes, one soft sun for contact shadows, ambient occlusion.
- **Machine colours (only on the object):** orange `#D9542B`, cobalt `#2C4CC9`, sun `#E5A83A`, mint `#3AA985`, lilac `#9C88E0`, body `#EBE5D9`. UI accent: the orange of the idea, used once per screen.
- **Type:** Fraunces 300 (display, italic for emphasis), Geist 400/500 (text), Geist Mono (labels, small caps).
- **UI:** text links with a 1 px underline, hairline leader labels, a six-dot index, fine timelines. No cards, no pills, no filled buttons.

### Still to improve in production (known from these renders)
The glass and the printed ticket text need higher-resolution textures. The screen should be brighter and sharper. Label placement should be automatic so labels never cross the machine. The machine needs modelled bevels and seams rather than code boxes. These are production-polish items, not concept changes.

---

# v1 (superseded by v2 above)

## 1. Why a third round

Your feedback on round 2 was right on two counts:

1. **It lost the brief.** Round 2 dropped the ideas you asked for by name: the central object that **separates into components and reassembles** ("The Core of Creation"), the **workshop/laboratory** with an **API request/response visualiser**, backend communication and agent orchestration, and projects explained through their **architecture**.
2. **The design quality was not good enough.** Low-poly islands and simple shapes looked like a toy or a template, not like an art-directed product.

Round 3 starts from the brief, not from a metaphor, and is designed screen by screen.

## 2. The idea

> **Everything begins with an idea. I build what comes next.**
> ORIGIN is a machine. You drop an idea in at the top, it travels through six modules, and something real comes out at the bottom.

The machine is a tactile, colourful piece of hardware, like a beautifully made synthesiser or desk instrument.
It has rounded painted-metal modules, glass tubes, rubber cables, steel knobs and switches. Each of its six modules is one part of how you build:

| Module | Looks like | Stands for |
| --- | --- | --- |
| 01 Engineering | The cream chassis everything plugs into | PHP, Laravel, backend + frontend fundamentals |
| 02 Integration | Orange port bank with cables | REST APIs, webhooks, ToyyibPay, Billplz, Stripe, CHIP |
| 03 Data | Stacked cobalt trays with status lights | PostgreSQL, MySQL, schema design |
| 04 Intelligence | Yellow base, glass dome, warm core | AI features, Claude Code + Codex, agents, local AI |
| 05 Experiments | Mint control deck, toggles and sliders | Prototypes, side projects, the lab |
| 06 Next | Lilac periscope looking ahead | Where you are heading |

**The key mechanic: the same modules rearrange themselves into every system.** This turns the "exploded view" from a one-time trick
into the way the whole site explains engineering:

- In **Core** the machine **comes apart** into its six modules and **reassembles** as you scroll back.
- In **Work** the modules **reassemble into a project's real architecture**: for MaiGambar, the control deck becomes the booking page, the port bank the Laravel API, the trays MySQL, the periscope Stripe. Glass pipes carry requests between them.
- In the **Lab** the same modules become a **live API + webhook flow you can step through and break**.
- In **Services** the machine **prints your estimate** on a paper ticket from the real rate card.
- In **Path** you see **every version of the machine**: one module added per job, 2019 → now.

Colour is the wayfinding system. Each module has a colour, and each section takes the colour of the module that drives it. The six colours appear together only on the machine and in the module strip at the bottom of every screen.

## 3. The storyboard (rendered in the browser with Three.js)

Working study: [`studies/origin-machine.html`](studies/origin-machine.html). Open it with `?f=arrival`, `core`, `work`, `lab`, `services` or `path`, or use ← / → to step through.

### Frame 1 · Arrival
![Arrival](studies/img/m-arrival.webp)
The machine sits assembled on a cobalt studio sweep. An orange idea waits in the glass hopper. Click it (or press *Drop an idea*) and it rolls through
the tube, every module wakes up in turn (lights, dial, switches), and the camera follows it to the output slot. That is the opening cinematic: 4–6 seconds, skippable, and
instant with reduced motion. Two equal paths from the first screen: **Hire me as an engineer** / **Start a project**.

### Frame 2 · Core (comes apart, goes back together)
![Core](studies/img/m-core.webp)
Scrolling lifts each module straight up out of its slot: a clean, mechanical separation, no spinning. Selecting a module (click, or the 01–06 strip)
opens its card: tools, and **proof**, which links to projects and lab experiments. Scrolling back reassembles it.

### Frame 3 · Work (reassembled as a project's architecture)
![Work](studies/img/m-work.webp)
Each project rebuilds the machine into its own architecture, with requests flowing through glass pipes. Beside it, the case study:
problem, your part, stack, status, then *How it works* (step through one request) and *Decisions and trade-offs*.
Switching project makes the modules travel to their new positions: the transition itself explains how the systems differ.

### Frame 4 · Lab (how APIs really work)
![Lab](studies/img/m-lab.webp)
Experiment 01, *Anatomy of a payment*: customer → your server → gateway → webhook → verify signature → mark paid, once. You step through it and
**break it** (duplicate callback, closed tab, bad signature) and see the real request on the right and how the server handles it. Simulated in the browser; no provider is contacted.
More experiments use the same parts: *Schema bench* (real PostgreSQL in the browser), *Agent run replay* (orchestrating AI agents), *Request anatomy*.

### Frame 5 · Services (the freelance side, built in)
![Services](studies/img/m-services.webp)
Your real packages and prices from `data/rate-card.json`. Pick what you need and the machine prints the estimate as a paper ticket; then send it on WhatsApp or download the rate card.

### Frame 6 · Path
![Path](studies/img/m-path.webp)
Five versions of the machine on a shelf, Rev A (2019) to Rev E (now), each with the modules that job added. Click one for the role, what you did and what you learned.

### Phone
![Phone](studies/img/m-arrival-mobile.webp)
The machine sits above the headline. On phones the opening plays shorter, the Core list stacks under the machine, and the lab panels become tabs.

## 4. How this answers the brief, point by point

| Brief | Where it lives |
| --- | --- |
| A · The Arrival: a sculptural object in an architectural space, cursor/scroll/direct interaction | Frame 1: the machine on a studio sweep; cursor parallax, click the idea, scroll to Core |
| B · The Core: separates into Engineering, AI, Integration, Data, Experimentation, Future | Frame 2: six modules, exploded and reassembled |
| B · "do not limit yourself to an exploded object" | The modules also **reassemble into each project's architecture** and the lab flows |
| C · Projects as worlds, explaining problem, contribution, tech, architecture, decisions, results | Frame 3: each project is its own arrangement of the machine + case study |
| D · Workshop: API request/response, databases, backend communication, agent orchestration | Frame 4 + lab experiments list |
| E · Personal journey, not a generic timeline | Frame 6: the machine's revisions |
| F · Final connection: contact, GitHub, LinkedIn, résumé | The Contact button on every screen; a final screen where the machine's output slot hands you a contact card |
| Your round-1 note: bold and colourful, not cold | Six-colour system, cream hardware, warm light |
| D2 / D3: keep rates and freelance, balanced audiences | Frame 5, and the two paths on Frame 1 |

## 5. Other ideas I considered for this round (and why the machine wins)

| Idea | Why not the main concept |
| --- | --- |
| **The Kitchen**: ideas as ingredients, systems as recipes (Malaysian kitchen) | Warm and personal, but a cooking metaphor struggles to show APIs and databases honestly. |
| **The Transit Map**: each project is a line, requests are trains | Great for architecture, but flat and diagrammatic: no central object, weaker arrival. |
| **The Workshop Room**: a full 3D studio you walk around | Explorable, but heavy, slow to navigate, and the information hides in a room. The machine keeps the workshop feeling while staying fast. |
| **Origin Island** (round 2) | Personal, but it couldn't explain engineering; the island town told nothing about how systems work. |

## 6. Design system

- **Colour:** cobalt `#2B47E3`, orange `#FF6A2B`, sun `#FFC12E`, mint `#2FD09C`, lilac `#B49CFF`, cream `#EFE8D9`, ink `#141414`, lab graphite `#18191D`. Flat-colour studio backgrounds, no gradients, no neon, no glass panels in the UI. The only glow is the idea token.
- **Type:** **Archivo** (variable width: expanded and heavy for headlines, normal for text) + **IBM Plex Mono** for labels, code and numbers. Both free (OFL).
- **3D look:** painted metal with clear coat, brushed steel, rubber, real glass; one soft key light and soft shadows, like a product photo. Every module has printed label plates, screws, knobs: detail you discover up close.
- **Motion:** mechanical and precise. Modules travel on straight lines with soft ease-in-out and never bounce or spin. The idea token is the only thing that moves freely. Every animation shows assembly, flow or cause and effect.
- **UI:** solid cards in ink or cream, square-ish corners (6–10 px), no pill buttons, a six-colour module strip as the persistent index.

## 7. Honest notes on the study

- These renders come from a quick study made in a few hours, rendered in software. Production adds: modelled bevels and seams, engraved labels, ambient occlusion, better glass, animation, the cursor and click interactions, and a real performance budget (doc 07).
- The MaiGambar problem line and architecture are **placeholders** that you need to confirm. So are the Path roles and the "Proof" links in Core. Nothing will ship unconfirmed.
- The machine is made from simple, procedural shapes on purpose: it can be built and kept consistent in code, and it runs well on phones (few materials, no big textures).

## 8. What changes in the other documents once approved

| Doc | Change |
| --- | --- |
| 00 Vision | Unchanged goals; the "one object, one language" principle returns, now as the machine. |
| 02 Experience | Rewritten around the six frames above and the reassembly transitions. |
| 03 IA | Adds `/services`; each project gets an `architecture` block (modules, roles, pipes) that drives the 3D reassembly *and* an accessible diagram. |
| 04 / 05 Tech | Same stack (Astro, Three.js, GSAP, Svelte islands for the lab, static on GitHub Pages). |
| 06 Assets | The machine is built in code from a parts definition; no large textures. |
| 09 Roadmap | Phase 2 = the machine + arrival; Phase 3 = core explode/reassemble; Phase 4 = work architectures; Phase 6 = lab. |
