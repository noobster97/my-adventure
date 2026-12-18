# 03 · Information architecture

## 1. Sitemap

```
/                         Home: Origin → Core → Work (register) → Lab (teasers) → Path (summary) → Contact
/core                     The assembly and bill of materials, in full (also the no-JS version of the sequence)
/work                     Drawing register: all projects, filterable by capability and type
/work/<slug>              Project sheet
/lab                      Test bench index
/lab/<slug>               One experiment (full screen, with explanation and transcript)
/path                     Revision history in full: roles, what changed, what I learned
/contact                  Title block (also the end of every page)
/resume                   Résumé summary page (HTML) + request/download (decision D7)
/services                 Optional: the current rate card, kept for client work (decision D2)
/404                      Lost-in-the-drawing page: links back to the origin
```

Redirects: the current site uses hash routes (`#/work`, `#/rates`, `#/about`, `#/contact`, plus old `#projects`, `#experience`).
A tiny script on `/` maps those to the new URLs, so old shared links keep working (doc 08).

## 2. Navigation hierarchy

1. **Primary:** Core · Work · Lab · Path · Contact (+ Résumé as a utility link).
2. **Secondary:** within Work, filters by capability (the six parts) and type (SaaS, business system, mobile, integration). Within a sheet, an on-page index of its 6 sections.
3. **Cross-links (the main IA idea):** every capability (part) links to the projects and experiments that prove it, and every project lists which parts it used. Core → Work → Lab is a graph, not three silos.

## 3. Content model

Content lives in typed files in the repository (Markdown/MDX with front matter validated by a schema at build time; doc 04 §6).
Missing required fields fail the build, which is how "no fabricated content" is enforced mechanically: every claim field has a `source` flag.

### `parts` (6 entries)
```yaml
id: "04"
name: Intelligence & AI
summary: 2–3 sentences
tools: [Gemini API, Claude Code, Codex, ...]
evidence: [maispend, design-web-visualizer, lab/agent-replay]
```

### `projects`
```yaml
slug: maigambar
title: MaiGambar.my
sheet: "02.01"
type: SaaS platform
year: 2025              # to confirm
status: live | internal | archived
role: What I did (solo / team of N, my part)
parts: ["01", "02", "03"]      # capabilities used
stack: [Laravel, React, TypeScript, Stripe, MySQL]
links: { live: https://maigambar.my, repo: null }
confidential: false            # true → no client names, screenshots blurred or omitted
problem: ...
contribution: ...
architecture: diagram file reference (nodes + edges, see below)
decisions:
  - title: ...
    options: [...]
    choice: ...
    tradeoff: ...
challenges: [...]
outcomes:
  - text: "Live product with paying users"
    verified: true             # build fails if a shown outcome is not verified
media: [poster, video, screenshots with alt text]
```

### `diagrams`
Architecture diagrams are **data**, not images: a small JSON/YAML of nodes (service, database, external API, client) and edges (request, webhook, job), rendered by one SVG component in the drawing style. This keeps every diagram consistent and makes them interactive and accessible for free.

### `experience` (revisions)
```yaml
rev: D
from: 2024
to: 2026
role: Full Stack Developer
org: Murtadha Dakwah Center (MADAD)
did: [Attendance app, Hall and restaurant booking, Admin panels]
learned: [...]
```

### `lab`
```yaml
slug: payment
title: Anatomy of a payment
kind: simulation | replay | live-in-browser
size: "~40 KB" | "~3 MB (loads on request)"
transcript: Markdown text describing every step
```

### `site`
Name, role line, location, languages, email, links, résumé policy, analytics ID. One file.

## 4. Project inventory (from the current site; every line needs your confirmation)

| Sheet | Project | Type | Stack (current site) | Assets in repo | Public detail OK? |
| --- | --- | --- | --- | --- | --- |
| 02.01 | MaiGambar.my | SaaS, photography booking | Laravel, React, TypeScript, Stripe, MySQL | video, poster, 2 screenshots | ? |
| 02.02 | maispend | AI SaaS, personal finance | Laravel, Next.js, React, TypeScript, Tailwind, Stripe, Gemini | video, poster, landing shot | ? |
| 02.03 | Design Web Visualizer | AI design tool | React, TypeScript, Vite, Gemini | 2 videos, posters | ? |
| 02.04 | Cooperative web system (Koperasi AIMS Pulau Pinang) | Web system | Laravel, PHP, MySQL | screenshot | client name: ? |
| 02.05 | Student attendance system | Mobile + web | Flutter, Laravel, PHP, MySQL | 2 screenshots | ? |
| 02.06 | Hall booking system | Booking | Laravel, PHP, MySQL | 2 screenshots | ? |
| 02.07 | Restaurant booking system | Booking | Laravel, PHP, MySQL | image | ? |
| 02.08 | Gold NOW investment app | Mobile app | React Native | image | ? |
| new | Clinic queue system (GEITNA) | Business system | PHP, PostgreSQL? | none | likely confidential |
| new | Sales team system (GEITNA) | Business system | ? | none | likely confidential |
| new | Payment gateway integrations | Integration work | ToyyibPay, Billplz, Stripe, CHIP | none | as a capability, yes |

Recommended flagship sheets for version 1 (full case studies): **MaiGambar.my**, **maispend**, and one business system
(clinic queue or attendance) told without confidential details. The rest appear in the register with a short entry until their full sheet is written.

## 5. Claims that need verification before reuse

The current site shows: "6+ years", "15+ projects shipped", "1000+ users served", "40% less time spent on attendance",
"99.9% system uptime", "live product with paying users / monthly subscriptions". These will **not** be carried over unless you confirm
each one and how it was measured. Unconfirmed claims are reworded as plain facts (for example "used daily by staff" instead of a percentage).

## 6. Content tone
- First person, plain English, short sentences. Technical where it helps, never jargon for its own sake.
- Professional depth on project sheets; warmth and personality in the Path and Contact copy.
- Labels in the drawing language are factual and short (`PART 04 · INTELLIGENCE & AI`), never theatrical.
