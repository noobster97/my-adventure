# 08 · GitHub deployment strategy

## 1. Current state (checked in this session)

- Repository `noobster97/my-adventure` is **public**, default branch `main`, GitHub Pages is **enabled**.
- There is no `.github/workflows`, and the site has no build step on the server: Pages serves the repository files directly (a static `index.html` + JS/CSS). The live URL used in the site's metadata is `https://noobster97.github.io/my-adventure/`.
- Routing is hash-based (`#/work`) because GitHub Pages has no server-side rewrites.
- The exact Pages source setting could not be read through this session's GitHub access; you can see it under **Settings → Pages**.

## 2. Is GitHub Pages right for ORIGIN?

Yes. Everything in the plan is static output.

| Need | Pages OK? | Note |
| --- | --- | --- |
| Static HTML/CSS/JS, multiple pages | Yes | Astro generates real files per route (`/work/maigambar/index.html`), so no rewrites are needed. |
| 3D models, videos | Yes | Well within limits (site ≈ 20–40 MB; Pages publishes sites up to about 1 GB; soft limit 100 GB bandwidth/month). |
| WebAssembly (PGlite) | Yes | Served as static files with the correct MIME type. |
| Custom headers (CSP, long cache rules) | **No** | Pages does not allow custom headers. Hashed filenames give good caching anyway; a CSP can be set with a `<meta>` tag (partial). |
| Server code, secrets | No | Not needed (doc 04 §8). |
| Custom domain + HTTPS | Yes | Free certificate. |

If custom headers or server functions become important later, Cloudflare Pages or Netlify are drop-in alternatives for the same static build.

## 3. Build and deploy workflow

`.github/workflows/deploy.yml`:
1. **Trigger:** push to `main`, plus manual run.
2. **Build job:** `withastro/action` (installs, builds, uploads the Pages artifact). Node version pinned.
3. **Checks job (on pull requests):** type check, content schema validation, Playwright e2e (JS on/off, WebGL off, reduced motion), axe, Lighthouse CI budgets. A failing check blocks the merge.
4. **Deploy job:** `actions/deploy-pages` to the `github-pages` environment.

One-time manual step (only you can do this): **Settings → Pages → Build and deployment → Source: GitHub Actions.**

## 4. URL and base path

| Option | URL | Config | Notes |
| --- | --- | --- | --- |
| A. Keep project site | `noobster97.github.io/my-adventure/` | `site: 'https://noobster97.github.io'`, `base: '/my-adventure'` | Zero cost. All internal links and asset paths must use the base (Astro helpers do this; tests check for broken paths). |
| B. User site | `noobster97.github.io/` | New repo named `noobster97.github.io`, no base | Shorter URL, free. Requires a new repository. |
| C. **Custom domain** (recommended) | e.g. `syafiq.dev` (availability unchecked) | `site: 'https://<domain>'`, no base; a `CNAME` file in `public/`; DNS records at the registrar | Most professional and portable; recurring domain fee (doc 05). |

Recommendation: **C** if you are happy to pay for a domain, otherwise **A** (it keeps the existing URL and any links people already have). Decision D4.

## 5. Migration from the current site

The current site is a working, client-facing freelance site with a rate card, a 3D paper desk and the "Kertas" mascot. ORIGIN changes the audience and the identity, so the migration must be deliberate:

1. Build ORIGIN on a feature branch; the live site stays untouched until launch.
2. Preview builds: deploy pull-request builds to a preview location (a separate Pages-enabled repo or a free Cloudflare Pages preview) so you can review on your phone before launch. Decision D8.
3. Decide what happens to the current site (decision D2):
   - **(recommended)** ORIGIN becomes the site; the rate card is rebuilt as a plain `/services` page in ORIGIN's style using the same `data/rate-card.json`; the paper desk and Kertas are retired (kept in git history and tagged `legacy-v1`).
   - or keep the current site at `/studio/` (more to maintain, two identities);
   - or keep the current site as-is and put ORIGIN in a new repo/domain.
4. Old hash links (`#/work`, `#/rates`, `#/about`, `#/contact`, `#projects`, `#experience`) are redirected by a small script on `/`.
5. Tag the last version of the current site (`legacy-v1`) before the switch, so it can be restored in one step.

## 6. Repository structure after migration

Doc 04 §3. Old root files (`desk.js`, `playful.js`, `style.css`, …) are removed from `main` at launch (still in history and the tag).
Planning docs stay in `/docs/planning/` and are updated whenever an approved decision changes.

## 7. Launch checklist (summary; full list in doc 09)
Pages source switched to Actions · custom domain DNS verified and HTTPS enforced (if C) · all routes return 200 on the public URL ·
no 404s in the network log · Open Graph previews checked in LinkedIn and WhatsApp · analytics events firing on the public URL · old hash links redirect.
