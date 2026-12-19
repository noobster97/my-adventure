# 10 · Risks and open questions

## 1. Risks

| # | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R1 | **Hero model quality falls short** of the studies' promise (it ends up looking like "CG"). | Medium | High | Scripted machined geometry (doc 06) plays to what can be built well; bevels, engraving and machining marks; a dedicated look-review gate in Phase 2 before anything is built on it. |
| R2 | **Content gaps:** project details, decisions and outcomes are not available, so sheets become thin. | High | High | Phase 0 checklist; ship 3 strong sheets rather than 8 weak ones; short register entries for the rest. |
| R3 | **Client confidentiality** (clinic, government, cooperative systems). | High | Medium | `confidential` flag: no client names or real data; illustrative schemas and diagrams only; you approve each sheet. |
| R4 | **Inherited unverified metrics** (40 %, 99.9 %, 1000+, 15+). | Certain unless confirmed | High (credibility) | Not reused until you confirm and say how each was measured (doc 03 §5). |
| R5 | **Mobile GPU performance** and thermal throttling. | Medium | Medium | Lite tier by default on phones, governor, baked shadows, real-device testing in Phase 2. |
| R6 | **Scope creep**: lab experiments, per-project worlds, sound. | High | Medium | v1 scope fixed in doc 09; extras go to a v1.1 list. |
| R7 | **Dark rendered view hurts readability**. | Medium | Medium | Long-form content always in the drawn (paper) view; contrast tested. |
| R8 | **The metaphor gets heavy-handed** (CAD cosplay). | Medium | Medium | Rules in doc 01 §6; copy review at each gate. |
| R9 | **Audience shift loses current clients** (the site now sells to Malaysian SMEs in BM/English). | Medium | Medium | Decision D2/D3; keep `/services`, and optionally a BM summary. |
| R10 | **Base-path bugs** on `/my-adventure/` (broken assets only on the live URL). | Medium | Medium | Astro base helpers; e2e run against the deployed URL; or custom domain. |
| R11 | **Software-only rendering in this environment**: frame rates cannot be measured here. | Certain | Low | Real-device checks by you in Phases 2–3 (preview link + short report or recording). |
| R12 | **WebGPU / library churn** (three.js releases monthly). | Low | Low | Pin versions; WebGL 2 renderer; update deliberately. |
| R13 | **Licence surprises.** | Low | Medium | OFL fonts, CC0 HDRI only, `ASSETS.md`; GSAP licence reviewed (fine for a portfolio). |
| R14 | **Public contact details** (WhatsApp number is public today). | — | Low | Your choice (D7); could switch to email + LinkedIn only. |

## 2. Open questions (non-blocking, answer when you can)

1. **OutSystems:** at which role/years did you use OutSystems, and what did you build with it?
2. **PostgreSQL:** which projects used PostgreSQL (the current site's project stacks mostly say MySQL)?
3. **Payment gateways:** which projects used ToyyibPay, Billplz, Stripe and CHIP, and what did you build (hosted checkout, webhooks, recurring billing, refunds, reconciliation)?
4. **AI work:** concrete examples of AI agents, automation or local AI you have built or run (tools, models, what it did). These shape Part 04 and lab L3.
5. **Cloud/servers:** which environments (e.g. VPS, Hostinger, Vercel, Azure) and what you managed yourself.
6. **Years:** the site says 2019–now; "6+ years" is consistent with that. OK to state?
7. **Name and handle:** "Muhammad Syafiq", "Syafiq", or full "Muhammad Syafiq bin Md Asri" in the title block?
8. **Malay:** should any part of the site be in Bahasa Melayu?

## 3. Content checklist needed from you

For each **flagship project** (suggested: MaiGambar.my, maispend, one business system):
- [ ] One-paragraph problem statement (who, what pain)
- [ ] Your role and what you personally built; team size
- [ ] Stack, confirmed
- [ ] Rough architecture: main components, databases, external services (a phone photo of a sketch is enough)
- [ ] 2–4 decisions you made and why (e.g. "Laravel queues for webhooks because…")
- [ ] Hardest problem and how you solved it
- [ ] Outcomes you can state truthfully (with how you know)
- [ ] Screenshots / screen recordings (you have some already in `assets/`), live link, repo link if public
- [ ] What must stay confidential

For the **site overall**:
- [ ] Confirmed experience table (doc 02 §2, Path) including OutSystems
- [ ] Email address you want public; GitHub and LinkedIn URLs (current: `github.com/noobster97`, `linkedin.com/in/muhammadsyafiq97`)
- [ ] Résumé: current PDF (kept private unless D7 says publish) and the text for an HTML résumé summary
- [ ] A portrait photo? (Optional. The concept does not need one; the title block can work without.)
- [ ] Confirmation or removal of each metric listed in doc 03 §5

## 4. Decisions recorded so far (round 1, 2026-12-18)

| # | Your answer | Consequence |
| --- | --- | --- |
| D1 | **Explore other concepts.** Feedback on round 1: the object felt generic, too cold/corporate, not ambitious enough, and the engineering-drawing metaphor does not feel like you. Wanted: an explorable world, a living system, a cinematic journey and a workshop/studio, with a **bold and colourful** mood. | Round 2 concepts in [01b](01b-concept-round-2.md). The "Rendered & Drawn" direction in doc 01 is **superseded**; its typography, colour and drawing rules no longer apply. |
| D2 | **Replace the current site entirely, but keep rates and the freelance side**: it is a portfolio and must still sell services. | ORIGIN replaces the current site. Services and the rate card (`data/rate-card.json`, instant estimate, downloadable rate card) are rebuilt inside ORIGIN as a first-class section, not a side page. |
| D3 | **Equal balance** between employers/tech leads and clients. | Homepage offers two clear paths (hire me as an engineer / work with me on a project) from the first screen. |
| D4 | **Keep `noobster97.github.io/my-adventure/`.** | Astro `base: '/my-adventure'`; e2e tests run against the deployed URL to catch base-path bugs (R10). No domain cost. |

Round 2 (also rejected): you asked for better ideas, reminded me of the reassembling object and the API/backend lab, and asked for better design. Round 3: [01c](01c-origin-machine.md).

Round 3 v1 feedback: keep the machine; make it more premium and realistic; warm light studio; more refined, cinematic, fewer boxes, different fonts; rework every section. Answered by v2 in [01c](01c-origin-machine.md).

Round 3 v2 feedback: apply layout logic (no overlapping layers), still not premium, the machine design isn't iconic, pages feel empty, not memorable; reference Teenage Engineering. Answered by v3 (ORIGIN MS-06) in [01c](01c-origin-machine.md).

Round 3 v3 feedback: bigger instrument, more premium, coloured backdrop, your name (Syafiq) as the title, new copy, new nav, lighter bottom rows, text placement. Answered by v4 in [01c](01c-origin-machine.md).

v4 feedback: the colour combination isn't nice; use soft colours in a harmonious palette. Three soft palettes in [01c](01c-origin-machine.md) (v5).

Palette chosen: **B · Powder & Peach**.

**Approved 18 Dec 2026 ("Approve and build"):**
- **D1:** the SYAFIQ MS-06 direction (doc 01c, v4 layout) in the Powder & Peach palette.
- **D5:** English only for v1.
- **D6:** Svelte 5 for the interactive lab islands.
- **D7:** keep "Request my résumé" (no public PDF); email, LinkedIn, GitHub, WhatsApp links.
- **D8:** preview links at each phase gate.
- **D9:** no per-project 3D worlds in v1; the instrument reconfigures per project.
- **D10:** Astro (static) + Three.js + GSAP, deployed to GitHub Pages by GitHub Actions at `noobster97.github.io/my-adventure/`.

Stage 2 has started. During the build the new site lives in `site/` so the live site (served from the repo root of `main`) is untouched until launch.

## 5. Decisions that need your approval (original list)

| # | Decision | Recommendation | Why it matters |
| --- | --- | --- | --- |
| **D1** | Creative direction | **"Rendered & Drawn"**: study A (machined object in a niche) for wonder + study B (engineering drawing) for information, joined by the view-switch transition. Study C rejected. | Everything else follows from it. |
| **D2** | What happens to the current site (rate card, paper desk, Kertas mascot) | ORIGIN replaces it; rate card survives as a plain `/services` page; old site tagged `legacy-v1`. | Affects scope, audience and existing client links. |
| **D3** | Audience priority | Employers/tech leads first, clients second (as in doc 00). | Sets tone, homepage order and whether prices appear. |
| **D4** | URL | Custom domain (yearly fee), otherwise keep `noobster97.github.io/my-adventure/`. | Cost, professionalism, base-path complexity. |
| **D5** | Language | English only for v1. | Scope. |
| **D6** | Island framework for the lab | Svelte 5 (alternatives: Preact, vanilla). | What you will maintain yourself. |
| **D7** | Résumé and contact | Keep "request résumé" (no public PDF) + email, LinkedIn, GitHub; WhatsApp optional. | Privacy vs convenience for recruiters. |
| **D8** | Preview deployments | Yes: preview builds for review on your phone before launch (free). | Lets you review each gate on a real device. |
| **D9** | Per-project 3D worlds | Not in v1: interactive diagrams instead; revisit for one flagship later. | Biggest scope lever. |
| **D10** | Stack | Astro + vanilla Three.js + GSAP + Svelte islands + PGlite on demand, GitHub Pages via Actions (doc 05 §9). | The main architecture decision. |
