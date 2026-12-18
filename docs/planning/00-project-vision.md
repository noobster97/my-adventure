# 00 · Project vision

## The idea in one line

> Every system has an origin. **ORIGIN** is a single engineered object, shown two ways: rendered and drawn. Taking it apart explains how I think, what I have built and where I am going.

The CAD meaning of the word does the work. In every 3D tool, the **origin** is the point `(0, 0, 0)`
that every model is built from. The site treats Syafiq's work the same way: one origin, many parts,
each one measured, documented and traceable to real projects.

## Objectives

| Objective | What it means in practice | How we know |
| --- | --- | --- |
| **A. Personal identity** | A recognisable visual and verbal identity: an engineer who builds systems and experiments with AI, not an agency and not a template. | A visitor can describe the site afterwards ("the one with the machined object that comes apart into a drawing"). |
| **B. Professional credibility** | Real projects with problem, contribution, architecture, decisions, outcomes. Nothing invented. | A technical lead can find, within two clicks, one architecture diagram and one engineering decision with its trade-off. |
| **C. Memorable experience** | An opening that rewards curiosity, plus a few interactive experiments that teach something. | Visitors scroll past the arrival and open at least one project or lab experiment (measured with the existing Umami stats). |

Creativity never costs usability: every word of professional content is readable as plain HTML, without WebGL and without JavaScript.

## Audiences (in priority order, pending your confirmation; see doc 10, decision D3)

1. **Employers and recruiters.** They scan quickly and need role, experience, stack and résumé in under 30 seconds.
2. **Technical leads and engineering teams.** They want depth: architecture, decisions, code, trade-offs.
3. **Potential clients.** They want proof it works and a way to start a conversation. (The current site serves Malaysian SME clients with a rate card; see decision D2.)
4. **Developers and enthusiasts.** They come for the lab and the craft, and they share it.

Each has a **fast path** that skips the experience: a persistent "Résumé / Work / Contact" link set, and a `/work` index readable in one screen.

## Experience principles

1. **One object, one language.** Everything visual derives from the ORIGIN part and the engineering drawing that documents it. No decoration that cannot be traced back to it.
2. **Rendered for wonder, drawn for understanding.** The dark rendered view creates the mood; the light drawn view carries information. Switching between them is the main transition of the site.
3. **Evidence over adjectives.** Prefer a diagram, a screenshot, a decision log or a working demo to a claim. No unverified numbers.
4. **Motion explains.** An animation is allowed only if it shows a relationship (assembly, flow, sequence, cause and effect).
5. **Content first, scene second.** The page is a complete document before the canvas loads. The 3D enhances it, never gates it.
6. **Quiet confidence.** Few colours, one accent, generous space, precise type. Detail rewards a closer look.
7. **Honest interactivity.** Every control does something real. Demos say what they are (a simulation, a replay) and never pretend to be live production systems.

## Success criteria (measurable)

| Area | Criterion |
| --- | --- |
| Credibility | Every project page has: problem, my role, stack, architecture diagram, 2+ decisions with trade-offs, outcome. Each fact traces to your confirmation (content checklist in doc 03). |
| Speed | Mobile Lighthouse Performance ≥ 90; LCP ≤ 2.5 s on simulated 4G; homepage HTML+CSS+fonts ≤ 150 KB before the 3D loads. |
| Access | Lighthouse Accessibility = 100; full keyboard journey; works with WebGL off, JS off, reduced motion on. |
| SEO | Each project is its own URL with title, description, Open Graph image and structured data. |
| Experience | 60 fps on a mid-range laptop; ≥ 30 fps with adaptive quality on a mid-range Android phone (tested on a real device in Phase 2). |
| Engagement (after launch) | Track: share of visitors who reach a project page, lab opens, résumé requests, contact clicks. No targets until a baseline exists. |
| Maintainability | Adding a project = adding one Markdown file and its images; no component code changes. |

## Out of scope for version 1

- A blog or CMS with an admin login.
- Live AI calls from the browser (they need a server and an API key; see doc 04 §8).
- Sound design (possible later; off by default if added).
- Multiple languages, unless decision D5 says otherwise.
