> **The site now lives in [`site/`](site/)** (Astro, built and published by GitHub Actions). See [`site/README.md`](site/README.md) and the plan in [`docs/planning/`](docs/planning/). The files below describe the previous site, kept for reference (tag `legacy-v1`). `data/rate-card.json` is still the single source of prices for the new site.

# Muhammad Syafiq Portfolio

Static portfolio site for Muhammad Syafiq bin Md Asri.

## Local Development

Fastest Windows option:

```text
Double-click start-local.cmd
```

Keep the terminal window open while viewing the site. If the terminal is closed, `127.0.0.1` will refuse the connection because the local server has stopped.

Install dependencies:

```bash
npm install
```

On Windows PowerShell, use `npm.cmd install` if script execution policy blocks `npm`.

Run the local dev server:

```bash
npm run dev
```

On Windows PowerShell, use `npm.cmd run dev`.

Open:

```text
http://127.0.0.1:4173
```

## Build

```bash
npm run build
```

## Pages

The site is a single `index.html` that works like an app: `router.js` shows one page at a time
using hash links, so it runs on GitHub Pages with no server config and the back button works.

| Page | Link |
| --- | --- |
| Home | `#/` |
| Work | `#/work` |
| Rates | `#/rates` |
| About | `#/about` |
| Contact | `#/contact` |

Old one-page links (`#projects`, `#experience`, `#rates`, ...) still redirect to the right page.

## Rate Card

The rate card page (`#/rates`) is built from one file: **`data/rate-card.json`**.
There is no database. Visitors can build an estimate, send it on WhatsApp/email and
download the rate card as an image, but they can't change prices. Only someone with write access to this
GitHub repo can publish changes.

### Edit prices: option A, visual editor (on your computer)

1. `npm run dev` (or double-click `start-local.cmd`)
2. Open `http://127.0.0.1:4173/rate-card-editor.html`
3. Change packages, prices, add-ons and notes. The preview updates as you type.
4. Click **Save to file** and pick `data/rate-card.json` (Chrome/Edge), or **Download** and replace that file.
5. Commit and push. GitHub Pages publishes it.

The editor only works on `localhost`. On the live site it shows an "Owner only" screen.

### Edit prices: option B, straight on GitHub (works from your phone)

Open `data/rate-card.json` on GitHub, click the ✏️ pencil, edit the numbers and **Commit changes**.

Field reference:

| Field | Meaning |
| --- | --- |
| `price` | Number only, in your main currency (`meta.currency`) |
| `prefix` | Small text above the price, e.g. `"From"` (or `""`) |
| `suffix` / `unit` | Text after the price. `/month` or `/year` = recurring. Anything else (e.g. `/page`, `/hour`) gets a quantity stepper in the estimate |
| `popular` | `true` highlights the card as "Most popular" |
| `meta.secondaryCurrency` | Optional. Add `{ "code": "USD", "symbol": "$", "rate": 0.21 }` to show a currency toggle (off by default, RM only) |
| `meta.updated` | "Updated" date shown on the page and in the rate card image's reference |

The **Download rate card** button makes a one-page PNG in the browser from the same JSON, so it
always matches the site. A visitor's estimate is saved separately with **Save quote** (a PNG marked
"ESTIMATE" with a reference number that also appears in their WhatsApp message). Both images carry a
faint website watermark and a footer with a reference and the `validUntil` date.

## Resume

The resume is **not** published on the site. The "Request my resume" buttons open WhatsApp with a
ready-made message, so you choose who receives it. Keep the PDF on your own computer.

Before sending it, you can add a faint name watermark (embedded as an image, so ATS resume
readers never see it):

```bash
pip install pypdf reportlab pillow
python3 scripts/watermark-resume.py path/to/new-resume.pdf
```

The script writes `muhammad-syafiq-resume.pdf` and `public/muhammad-syafiq-resume.pdf`. Send one
of them and do not commit either.

## Releasing changes (cache-busting)

Browsers, especially on phones, keep old copies of the site's CSS/JS for a while. Every CSS, JS
link in `index.html` carries a `?v=` version so a new release is picked up straight
away. After changing any `.css` or `.js` file, run this before committing:

```bash
python3 scripts/bump-version.py
```

(Price changes in `data/rate-card.json` don't need it; that file is always fetched fresh.)

## Paper Themes & Playful Bits

`themes.css` and `playful.js` add the interactive layer; the site works the same without them.

- **Paper switcher** (the "Paper" button in the top bar, or the round button on phones): Graph,
  Kraft, Blueprint and Chalkboard. The choice is saved in the browser. To add a paper, add a
  `html[data-paper="..."]` block in `themes.css` and an entry in `PAPERS` in `playful.js`.
- **Kertas the paper buddy** (bottom-left): its eyes follow the cursor, it waves when you come
  close and talks when clicked. Edit its lines in `LINES` in `playful.js`.
- **Hero doodles** drift with the cursor and dodge it; section title highlights redraw on hover.

All motion is switched off for visitors who ask for reduced motion.

On phones the doodles scatter from a tap, slide apart as you scroll and lean when the phone is
tilted (Android; iPhones don't share tilt without a permission pop-up, so we don't ask). Tapping
empty paper leaves a small ink burst, and first-time visitors get a one-off "Change the paper!" nudge.

## 3D Desk (the main view)

`desk.js` and `desk.css` make the site an app on a 3D paper desk, built with
[Three.js](https://threejs.org) (loaded from jsDelivr, pinned, no build step).

- The desk sits behind every page. Each page is an object on it: **photos = Work, price tag = Rates,
  ID card = About, paper plane = Contact**.
- **One rule:** tapping an object and tapping a page in the bottom dock do the same thing. The camera
  flies to that object, it lifts off the desk, and the page opens beside it. Tap empty desk, the ✕ or
  press Esc to go back. Links like `#/rates` still work and can be shared.
- **Desktop:** the page opens in a side panel on the right; the object sits on the left.
- **Phones:** the desk stays on the top half and the page opens in a bottom sheet. Drag the grip, tap
  it, or just scroll the page to open the sheet fully. Every page opens at half height first.
- **Home:** the hero text sits over the desk (left on desktop, in the sheet on phones). The desk opens
  flat, seen from above, then tilts into 3D.
- On the open object: tap the price tag to flip it to the most popular package per category (from
  `data/rate-card.json`); tap the plane (or any WhatsApp button on Contact) to send it flying; the Work
  photos play the app preview videos (`assets/*-preview.mp4`, only while Work is open, never with
  reduced motion or Data Saver).
- Everything obeys gravity: objects rest on the desk, lift a little on hover, stand up while their page
  is open, and drop back with a small bounce. The paper star and rubber band slide when your cursor
  nudges them.
- The desk is always the paper colour. The visitor's clock only warms the light on the objects a
  little, and evenings and nights switch on the desk lamp. Preview with
  `?desk-time=morning`, `day`, `evening` or `night`.
- **Kertas** lives on the desk: it walks to whatever page you open and says one line, its eyes follow
  the cursor, it hops and talks when poked (three quick pokes = backflip), reacts to paper changes,
  welcomes returning visitors and waves goodbye when you reach the end of a page. Its speech bubble
  always sits beside Kertas where it doesn't cover the open object. Edit the lines in `PAGE_LINES`,
  `POKE_LINES`, `PAPER_LINES` and `greeting()` in `desk.js`.
- Visits are counted only in the visitor's own browser (`playful.js`).
- If WebGL is missing, Data Saver is on, or Three.js can't load, the site is a normal multi-page site
  (pages, dock, page-turn transitions and the flat Kertas in the corner).

## Site Shell

`shell.css` (loaded last) gives every page the same frame: the logo in the top-left corner, the paper
switch and **WhatsApp me** in the top-right (they scroll away with the page), and one bottom dock with
the pages (Home, Work, Rates, About, Contact) on every screen size. Changing page turns it like a
sketchbook page (forward turns from the left edge, back from the right).

## Visitor Stats

`analytics.js` sends page views and a few events to [Umami](https://umami.is) (no cookies).
It is **off** until you add your website ID:

1. Create a free Umami Cloud account, add this site and copy its **Website ID**.
2. Paste it into `index.html`: `<meta name="analytics-id" content="YOUR-ID">`.

Events tracked: page views per page, `whatsapp-click`, `email-click`, `resume-request`,
`outbound-click`, `estimate-add`, `paper-change`, `buddy-click`, `desk-pick`. Nothing is sent from localhost.

## Media

Screenshots are WebP (max 1600px wide) and load lazily; videos are muted H.264 with a poster image
and only download when their slide is showing. Keep new videos under ~1 MB, e.g.:

```bash
ffmpeg -i in.mp4 -an -c:v libx264 -preset slow -crf 30 -vf "fps=24,scale=1280:-2" -pix_fmt yuv420p -movflags +faststart out.mp4
```
