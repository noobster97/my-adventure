# Muhammad Syafiq · portfolio

Every system on this site is a shop on one street. The street is modelled in code (no 3D files to download), it goes from
morning to night as you scroll, and the first lot is empty so a visitor can put their own business name on it.
Built with [Astro](https://astro.build) and [Three.js](https://threejs.org). It is published from this folder by the workflow below.

## Run it

```bash
cd site
npm install
npm run dev        # http://localhost:4321/my-adventure/
npm run build      # static site in dist/
npm test           # after a build: every page, desktop + phone + no-JavaScript, accessibility (axe)
npm run check:links     # after a build: every link and file it points to
npm run check:content   # what is still missing or unconfirmed
npm run stills          # redraw the pictures used when 3D is off, after changing src/scene
```

`npm test` uses Playwright from the machine (`NODE_PATH=$(npm root -g) npm test` if it is installed globally).

## Edit content

| What | Where |
| --- | --- |
| Projects | `src/content/projects/*.md` (one file each; images in `src/assets/projects/`) |
| Career path | `src/content/experience.yaml` |
| Name, links, contact | `src/data/site.ts` |
| Prices | `../data/rate-card.json` |
| A shop's building, sign and colours | `src/scene/shops.ts` |

**Nothing unconfirmed is shown.** A result or claim only appears once it is marked `verified: true` in its project file.
Empty fields (role, problem, decisions…) are simply hidden. `npm run check:content` lists what is still to write.

## Send someone a street with their shop on it

Add the name and the kind of business (`shop`, `cafe`, `clinic`, `salon`, `workshop` or `office`) to the link:

`https://noobster97.github.io/my-adventure/?shop=Kopi%20Pak%20Man&type=cafe`

The visitor lands with their sign already painted, and it is lit up at the contact section at the end.

## How it is put together

| Part | Where |
| --- | --- |
| Street: modelling kit, shops, signs, light and camera | `src/scene/` |
| The people and what each of them does | `src/scene/people.ts` |
| Rain, wet road, shadows and pop-up signs | `src/scene/weather.ts` |
| The kapcai ride: jobs, handling, far side of the road | `src/scene/ride.ts` (3D), `src/scripts/rider.ts` (buttons and cards) |
| Sound, all made in code | `src/scripts/sound.ts` |
| Scrolling, empty lot, menu | `src/scripts/home.ts` |
| The quote: five questions that build the visitor's shop, the price, and the kapcai that takes it to the inbox (Web3Forms). Prices come from `data/rate-card.json` | `src/components/Quote.astro`, `src/scripts/quote.ts` |
| What the visitor has ordered, shared by the price list and the quote | `src/scripts/order.ts` |
| What goes up on the shop for each thing ordered, and the house at the end of the road | `src/scene/parts.ts` |
| Shared movement: rolling numbers, sliding lists, thrown tickets. All stand still under reduced motion | `src/scripts/motion.ts` |

Visitors with reduced motion, data saver or no WebGL 2 get drawn pictures of the same shops. Add `?flat` to any link to see that
version. Without JavaScript the page is still complete.

## Before adding a screenshot

Check it for names, phone numbers and emails of real people, and cover them with a solid block (blur can be undone).

## Deploy

Pushing to `main` publishes it: `.github/workflows/deploy-site.yml` builds `site/` and puts it on GitHub Pages. Work on any other
branch does not touch the live site.

## Private preview

`npm run build:preview` makes `dist-preview/`: the same site with relative links and file pages (`work.html`), for a
private preview host that serves plain files. Asset files go in `assets/`
because that host reserves names starting with `_`.
