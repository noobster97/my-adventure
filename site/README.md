# SYAFIQ MS-06 · the new portfolio site

The new site (working name ORIGIN) built with [Astro](https://astro.build). It lives in `site/` until launch so the
current site, served from the repository root, keeps working. Plan and design decisions: [`../docs/planning/`](../docs/planning/).

## Run it

```bash
cd site
npm install
npm run dev        # http://localhost:4321/my-adventure/
npm run build      # static site in dist/
npm test           # after a build: every page, desktop + phone + no-JavaScript, accessibility (axe)
npm run check:content   # what is still missing or unconfirmed
```

`npm test` uses Playwright from the machine (`NODE_PATH=$(npm root -g) npm test` if it is installed globally).

## Edit content

| What | Where |
| --- | --- |
| Projects | `src/content/projects/*.md` (one file each; images in `src/assets/projects/`) |
| The six parts | `src/content/parts.yaml` |
| Career path | `src/content/experience.yaml` |
| Lab experiments | `src/content/lab.yaml` |
| Name, links, contact | `src/data/site.ts` |
| Prices | `../data/rate-card.json` (shared with the current site) |

**Nothing unconfirmed is shown.** A result or claim only appears once it is marked `verified: true` in its project file.
Empty fields (role, problem, decisions…) are simply hidden. `npm run check:content` lists what is still to write.

## Deploy

`.github/workflows/deploy-site.yml` builds `site/` and publishes it to GitHub Pages. It runs only when started by hand
until launch; at launch switch **Settings → Pages → Source** to **GitHub Actions** and enable the push trigger.

## Private preview

`npm run build:preview` makes `dist-preview/`: the same site with relative links and file pages (`work.html`), for a
private preview host that serves plain files. The current preview is a private Claude page only Syafiq can open:
https://claude.ai/artifact/FeXDduG1R2npQyRmT23b15 (updated at each phase gate). Asset files go in `assets/`
because that host reserves names starting with `_`.
