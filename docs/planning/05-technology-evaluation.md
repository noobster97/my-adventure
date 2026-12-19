# 05 · Technology and dependency evaluation

Principle: add a dependency only if it clearly improves the experience or the maintenance, and prefer tools that need no account,
no subscription and no server.

## 1. Site framework

| Option | Pros | Cons | Verdict |
| --- | --- | --- | --- |
| **Astro** (static) | HTML-first output, zero JS by default, islands for interactive parts, typed content collections, image pipeline, official GitHub Pages action and docs for `site`/`base` config | One more framework to learn than plain Vite | **Chosen** |
| Next.js (static export) | Huge ecosystem, React everywhere | Ships React runtime on every page; static export loses features; heavier for a content site | No |
| Plain Vite + vanilla (current site) | Simplest; already in the repo | No content collections, no per-page HTML generation, SEO for project pages needs hand-built pages | No: the current site's hash routing is the main SEO weakness |
| SvelteKit (static adapter) | Excellent DX | Content tooling less mature than Astro's for this use | Close second |

## 2. 3D

| Option | Pros | Cons | Verdict |
| --- | --- | --- | --- |
| **Three.js, vanilla**, WebGLRenderer | Mature, huge community, already used in the current desk tour, small surface, framework-free so it is reusable in any Astro page | More boilerplate than R3F | **Chosen** |
| React Three Fiber + drei | Declarative, many helpers | Pulls React into a mostly static site; extra runtime cost; scene is one object | No |
| Three.js **WebGPURenderer** | Future-facing; automatic WebGL 2 fallback | Search results disagree on its maturity (some sources still call it a work in progress, plus browser caveats); no feature in this scene needs it | Not now; revisit later |
| Spline | Fast visual authoring | Runtime is heavy, less control over materials/performance, hosted-editor dependency, paid tiers for some exports | No |
| Babylon.js | Very capable engine | Heavier; we do not need an engine | No |
| Pure CSS/SVG 3D | Lightest | Cannot do the lighting and materials the concept needs | Used for the drawn view and fallbacks |

## 3. Animation and scroll

| Option | Verdict |
| --- | --- |
| **GSAP + ScrollTrigger** | **Chosen.** All GSAP plugins became free for commercial use after the Webflow acquisition. Caveat: the licence still restricts use in tools that compete with Webflow's visual builders; a portfolio is unaffected. |
| Motion (Framer Motion) | React-centric; not needed without React. |
| CSS scroll-driven animations | Good for small DOM effects; used where supported for progressive enhancement, not for the 3D timeline. |
| **Lenis** smooth scroll | **Not by default.** Recent versions respect reduced motion, but smooth scrolling changes how scrolling feels, can be a motion trigger, and is reported to cause screen-reader position issues. Native scroll + ScrollTrigger is enough. Revisit only if a look test shows a clear need on desktop. |
| View Transitions API | **Chosen** for page transitions (native, progressive; Astro supports it). |

## 4. Interactive islands

| Option | Verdict |
| --- | --- |
| **Svelte 5** | **Recommended**: compiled, small, clear for state machines (payment flow). |
| Preact | Fine alternative (≈4 KB), if you prefer React-style code for future maintenance. |
| Vanilla TS + Web Components | Zero dependencies, more code. Good if you want no framework at all. |

This is decision **D6**: which style you would rather maintain yourself.

## 5. Asset pipeline (dev-time only, nothing shipped to visitors)

| Tool | Purpose | Licence / cost |
| --- | --- | --- |
| **Blender** (scripted with Python) | Model the ORIGIN part, bake AO/shadows, render stills | GPL, free |
| **glTF Transform** CLI | Meshopt geometry compression, KTX2 textures, dedupe, prune | MIT, free |
| **KTX-Software** (`toktx`) | Basis Universal texture encoding used by glTF Transform | Apache 2.0, free |
| **ffmpeg** | Video compression (recipe already in README) | LGPL/GPL, free |
| **Sharp** (via Astro) | Responsive images | Apache 2.0, free |

## 6. Testing and quality

| Tool | Purpose |
| --- | --- |
| Playwright (already available here) | End-to-end journeys, visual snapshots of key states, tier fallbacks, reduced-motion runs |
| axe-core | Automated accessibility checks in Playwright |
| Lighthouse CI | Performance/SEO/accessibility budgets on every pull request |
| TypeScript + `astro check` | Type safety, content schema validation |

## 7. Fonts

| Font | Licence | Cost |
| --- | --- | --- |
| Instrument Serif | SIL OFL | Free |
| Inter Tight | SIL OFL | Free |
| JetBrains Mono | SIL OFL | Free |

All self-hosted as WOFF2 subsets (no Google Fonts request at runtime, which also avoids a third-party connection).
**Optional paid upgrade:** a commercial text face such as Söhne (Klim Type Foundry) or a Pangram Pangram display face. Web licences
are typically a one-off fee scaled by monthly page views (often in the low hundreds of USD); exact prices must be checked on the
foundry site at purchase time. **Not needed**: the free set was used in the studies and holds up.

## 8. Third-party services and costs

| Item | Purpose | Cost | Required? | Alternative |
| --- | --- | --- | --- | --- |
| GitHub Pages + Actions | Hosting and builds | Free for public repos (soft limits: 100 GB/month bandwidth, 10-minute deploy timeout) | Yes | Cloudflare Pages, Netlify (also free tiers) |
| **Custom domain** (e.g. a `.dev` or `.my` name) | Memorable URL, portable if hosting changes | **Recurring yearly fee** (typically about USD 10–20/year for `.com`/`.dev`; `.my` domains are usually priced higher; check the registrar) | No | Keep `noobster97.github.io/my-adventure` |
| Umami Cloud | Privacy-friendly stats (already configured) | Free tier | No | Self-hosted Umami (needs a server), or none |
| jsDelivr / CDNs | Not used in production: everything is bundled and self-hosted | Free | No | — |
| Live AI demo (not in v1) | Would need an LLM API and a serverless proxy | **Pay per use**, plus abuse risk | No | Recorded replay (lab L3) |
| Form service (not in v1) | Contact form | Free tiers exist; paid above limits | No | Direct email/WhatsApp/LinkedIn links |
| Paid fonts | Typography upgrade | One-off licence | No | Free OFL set (chosen) |
| 3D assets marketplace | Not used | — | No | Model is built in-house (doc 06) |

**Nothing paid is required. The project works fully with zero recurring cost.** The only recommended paid item is a custom domain (decision D4).

## 9. Final recommendation

Astro + TypeScript, vanilla Three.js (WebGL 2), GSAP + ScrollTrigger, Svelte 5 islands for the lab, PGlite on demand,
plain CSS tokens, self-hosted OFL fonts, Blender + glTF Transform pipeline, Playwright + axe + Lighthouse CI, GitHub Pages via Actions.

## Sources checked in this session

- [Three.js manual: WebGPURenderer](https://threejs.org/manual/en/webgpurenderer) · [three.js forum: R3F WebGPU, WebGL2 fallback](https://discourse.threejs.org/t/r3f-webgpu-webgl2-fallback-tree-shaking/87188) · [ICS Media: Three.js on WebGPU](https://ics.media/en/entry/250501/) · [Utsubo: WebGPU migration guide](https://www.utsubo.com/blog/webgpu-threejs-migration-guide)
- [Webflow: GSAP becomes free](https://webflow.com/blog/gsap-becomes-free) · [GSAP standard licence](https://gsap.com/community/standard-license/)
- [Astro: deploy to GitHub Pages](https://docs.astro.build/en/guides/deploy/github) · [withastro/action](https://github.com/withastro/action)
- [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
- [glTF Transform CLI](https://www.npmjs.com/package/@gltf-transform/cli) · [three.js forum: KTX2 compression](https://discourse.threejs.org/t/compressing-a-gltf-textures-with-ktx2/40638)
- [Lenis README](https://raw.githubusercontent.com/darkroomengineering/lenis/main/README.md) · [Motion docs: Lenis](https://motion.dev/docs/lenis) · [Mozilla bug 1584859: smooth scrolling as a migraine trigger](https://bugzilla.mozilla.org/show_bug.cgi?id=1584859)
