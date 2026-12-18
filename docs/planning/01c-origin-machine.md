# 01c · Round 3: The Origin Machine

Status: **v2, awaiting your approval.** Supersedes rounds 1 (doc 01) and 2 (doc 01b). v1 of this round is kept below for the record.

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
