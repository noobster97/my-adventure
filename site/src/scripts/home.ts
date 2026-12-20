// Directs the one-page film: turns the scroll position (film events) into what the instrument does, which project
// slide is showing, and opens project sheets.
import type { FilmDetail } from './film';
import { go, at, scrollToPx, pause, filmOn } from './film';

const { steps, count } = (window as any).__home as { steps: { from: string; role: string; org: string; installed: string[]; adds: string[] }[]; count: number };
const fig = document.querySelector<HTMLElement>('.stage3d')!;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };

// ---- Camera keyframes (see stage.ts for what each value means). Wide screens put the instrument on the right of the
// words; tall screens put it above or below them.
type Cam = { az: number; el: number; look: number[]; size: number; fit: number; sx: number; sy: number; lock: number; zf: number };
const wide = () => innerWidth / innerHeight > 1.1;
const ZF0 = () => (wide() ? 0.42 : 0.88); // how much of the view the screen fills when the camera sits back from it
const K = {
  hero: (): Cam => (wide() ? { az: 14, el: 30, look: [0, 0, 0], size: 7, fit: 0.5, sx: 0.2, sy: 0.04, lock: 0, zf: ZF0() } : { az: 14, el: 34, look: [0, 0, 0], size: 7, fit: 1.06, sx: 0, sy: 0.24, lock: 0, zf: ZF0() }),
  build: (): Cam => (wide() ? { az: 26, el: 22, look: [0, 1.6, 0], size: 7, fit: 0.5, sx: 0.2, sy: 0.02, lock: 0, zf: ZF0() } : { az: 24, el: 24, look: [0, 1.6, 0], size: 7, fit: 0.86, sx: 0, sy: -0.24, lock: 0, zf: ZF0() }),
  about: (): Cam => (wide() ? { az: 4, el: 48, look: [0, 0, 0], size: 7, fit: 0.48, sx: 0.21, sy: 0.04, lock: 0, zf: ZF0() } : { az: 4, el: 50, look: [0, 0, 0], size: 7, fit: 0.9, sx: 0, sy: -0.26, lock: 0, zf: ZF0() }),
};
// Square above the screen; z 0 = sitting back (the screen fills ZF0 of the view), 1 = the screen's page fills the view.
const onScreen = (base: Cam, z: number): Cam => ({ ...base, lock: 1, zf: ZF0() + (1 - ZF0()) * z });
const mix = (a: Cam, b: Cam, k: number): Cam => {
  const o = { ...a } as Cam;
  for (const key of ['az', 'el', 'size', 'fit', 'sx', 'sy', 'lock', 'zf'] as const) o[key] = a[key] + (b[key] - a[key]) * k;
  o.look = a.look.map((v, i) => v + (b.look[i] - v) * k); return o;
};
// How I build: the camera visits the four layers of the instrument, top to bottom, while the others dim. Each layer's
// height once the instrument is apart (world units).
const LAYER_IDS = ['ui', 'features', 'backend', 'data'];
const LAYER_Y: Record<string, number> = { ui: 3.5, features: 2.45, backend: 1.4, data: 0.2 };
const NL = LAYER_IDS.length, E = 1 + NL; // build scene: intro 0..1, layers 1..E, then onto the screen
const layerCam = (id: string): Cam => ({ ...K.build(), el: 30, look: [0.3, LAYER_Y[id], 0], size: 6.6 });
// A position that holds for most of each step and moves only near its end: n + eased glide.
const hold = (x: number, from = 0.55) => { const n = Math.floor(x); return n + smooth((x - n - from) / (1 - from)); };
const seg = (x: number, a: number, b: number) => smooth((x - a) / (b - a));

// Only send the instrument what changed.
const last: Record<string, string> = {};
function send(type: string, detail: unknown) {
  const key = JSON.stringify(detail); if (last[type] === key) return; last[type] = key;
  fig.dispatchEvent(new CustomEvent(type, { detail }));
}

const slides = [...document.querySelectorAll<HTMLElement>('#work .slide')];
const rail = [...document.querySelectorAll<HTMLAnchorElement>('#work .rail a')];
const stacks = slides.map((el) => el.querySelector<HTMLElement>('[data-stack]'));
const PER = Number(document.getElementById('work')?.dataset.per || 1);

// ---- Pages on the screen. Work, Services and Contact live on the instrument's screen: the camera zooms into the
// screen until its page fills the view, and pulls back out to change page. Each page is drawn by the browser and laid
// exactly onto the screen with a CSS matrix3d (the corners come from the 3D view every frame), so the page and the
// screen are one surface: nothing fades and nothing is laid over anything.
type Page = { z: number; s: number; on: boolean };
const PAGES = ['work', 'services', 'contact'] as const;
const pageEl = Object.fromEntries(PAGES.map((id) => [id, document.getElementById(id)!])) as Record<string, HTMLElement>;
const state: Record<string, Page> = { work: { z: 0, s: 1, on: false }, services: { z: 0, s: 1, on: false }, contact: { z: 0, s: 1, on: false } };
let quad: number[][] | null = null, quadZ = -1;
// With no live 3D (still images), the page grows from the middle of the view instead.
const fakeQuad = (zf: number) => { const W = innerWidth, H = innerHeight, w = W * zf, h = H * zf, x = (W - w) / 2, y = (H - h) / 2; return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; };
function homography(q: number[][], W: number, H: number) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
  return `matrix3d(${a / W},${d / W},0,${g / W},${b / H},${e / H},0,${h / H},0,0,1,0,${x0},${y0},0,1)`;
}
let full = false; // a page fills the view exactly: the 3D underneath can rest
function placePages() {
  const W = innerWidth, H = innerHeight, live = fig.dataset.scene === 'live';
  // The band of the page that the screen shows (the screen is wider than the view's proportions).
  const band = Math.min(1, (0.86 / 2.04) * (W / H)), inset = ((1 - band) / 2) * H;
  full = false; let fullDark = false;
  for (const id of PAGES) {
    const p = state[id], el = pageEl[id];
    if (!p.on || Math.abs(p.s) >= 0.999) { el.style.opacity = '0'; el.style.pointerEvents = 'none'; continue; }
    const q = live && quad ? quad : fakeQuad(ZF0() + (1 - ZF0()) * p.z);
    const exact = p.z >= 0.999 && q.every(([x, y], i) => Math.abs(x - [0, W, W, 0][i]) < 2 && Math.abs(y - [0, 0, H, H][i]) < 2);
    el.style.opacity = '1';
    el.style.transform = exact ? 'none' : homography(q, W, H);
    // Inside the screen the page is cut to the glass; in the last part of the zoom the cut opens to the whole view.
    const open = seg(p.z, 0.55, 1);
    el.style.clipPath = exact || open >= 1 ? 'none' : `inset(${(inset * (1 - open)).toFixed(1)}px 0px ${(inset * (1 - open)).toFixed(1)}px 0px)`;
    el.style.setProperty('--sx', `${(p.s * W).toFixed(1)}px`);
    el.style.pointerEvents = exact && p.s === 0 && p.z >= 0.999 ? '' : 'none';
    if (exact && p.s === 0) full = true;
    if (p.z > 0.85 && Math.abs(p.s) < 0.5 && el.dataset.tone === 'dark') fullDark = true;
  }
  send('visible', !full);
  // Light header text only while a dark page fills the view.
  document.documentElement.dataset.tone = fullDark ? 'dark' : 'light';
}
fig.addEventListener('quad', (e) => { quad = (e as CustomEvent).detail; placePages(); });

function direct({ u }: FilmDetail) {
  const b = u.build, w = u.work, sv = u.services, a = u.about, c = u.contact;
  for (const id of PAGES) state[id] = { z: 0, s: 1, on: false };
  // Instrument: comes apart through "how I build", goes back together, then the camera settles square above the screen.
  const explode = smooth((b + 0.6) / 1.1) * (1 - smooth((b - (E - 0.3)) / 0.45));
  const q = clamp(hold(clamp(b - 1, 0, NL - 1), 0.6), 0, NL - 1), qi = Math.min(NL - 2, Math.floor(q)), qf = q - qi;
  const layer = b >= 0.85 && b < E - 0.3 ? LAYER_IDS[Math.round(q)] : '';
  let cam: Cam;
  if (sv < -1) {
    // Hero → how I build (layer by layer) → onto the screen → into Work.
    if (b < 0.4) cam = mix(K.hero(), K.build(), smooth((b + 0.8) / 1.2));
    else if (b < 1) cam = mix(K.build(), layerCam('ui'), seg(b, 0.4, 1));
    else if (b < E - 0.4) cam = mix(layerCam(LAYER_IDS[qi]), layerCam(LAYER_IDS[qi + 1]), qf);
    else if (b < E + 0.05) cam = mix(layerCam('data'), K.build(), seg(b, E - 0.4, E + 0.05));
    else cam = mix(K.build(), onScreen(K.build(), 0), seg(b, E + 0.05, E + 0.75));
    // Work slides onto the screen like a phone changing page, then the camera zooms in until it is the view.
    if (b > E + 0.6) { const z = seg(w, -1, 0); state.work = { z, s: 1 - seg(b, E + 0.6, E + 0.95), on: true }; if (w > -1) cam = onScreen(K.build(), z); }
  } else if (a < -1) {
    // Work → Services: out to the screen, swipe to the next page, back in.
    const z1 = 1 - seg(sv, -1, -0.62), sw = seg(sv, -0.62, -0.38), z2 = seg(sv, -0.38, 0);
    state.work = { z: z1, s: -sw, on: true };
    state.services = { z: sv < -0.38 ? z1 : z2, s: 1 - sw, on: true };
    cam = onScreen(K.build(), sv < -0.38 ? z1 : z2);
  } else if (c < -1) {
    // Services → About: out to the screen, the page swipes away to the year on the screen, the camera swings round.
    const z1 = 1 - seg(a, -1, -0.66), sw = seg(a, -0.66, -0.42);
    state.services = { z: z1, s: -sw, on: true };
    cam = a < -0.42 ? onScreen(K.about(), z1) : mix(onScreen(K.about(), 0), K.about(), seg(a, -0.42, 0));
    if (a > -0.42) state.services.on = false;
    // About → Contact begins: handled below once c > -1.
  } else {
    // About → Contact: the camera returns to the screen, Contact swipes on, and the camera zooms in.
    cam = mix(K.about(), onScreen(K.about(), 0), seg(c, -0.95, -0.5));
    const sw = seg(c, -0.5, -0.28), z = seg(c, -0.28, 0);
    state.contact = { z, s: 1 - sw, on: c > -0.5 };
    if (c > -0.28) cam = onScreen(K.about(), z);
  }
  send('camera', cam);
  document.getElementById('build')!.style.setProperty('--veil', (seg(b, 0.3, 0.9) * (1 - seg(b, E - 0.4, E))).toFixed(3));
  send('explode', a > -1 ? 0 : explode);
  send('part', '');
  send('layer', a > -1 ? '' : layer);
  placePages();
  // Words on About wipe in as the camera arrives and out as it leaves.
  document.getElementById('about')!.style.setProperty('--aw', (seg(a, -0.3, 0.05) * (1 - seg(c, -1, -0.78))).toFixed(3));
  // Screen: the idle waveform, the year on About.
  if (a > -0.95 && c < 0) {
    const i = clamp(Math.floor(a + 0.15), 0, steps.length - 1), s = steps[i];
    send('install', s.installed);
    send('screen', { year: s.from, role: s.role, org: s.org, note: s.adds.length ? `+ ${s.adds.length} part${s.adds.length > 1 ? 's' : ''} installed` : `${s.installed.length + 1} of 6 parts` });
  } else {
    send('install', ['02', '03', '04', '05', '06']);
    send('screen', { scope: true });
  }
  // Stills (before the 3D is live, or instead of it).
  fig.style.setProperty('--ex', explode.toFixed(3));
  fig.style.setProperty('--dv', (a > -1 ? 0 : seg(b, E + 0.05, E + 0.75)).toFixed(3));
  fig.dataset.at = a > -0.5 ? 'about' : b > -0.4 ? 'build' : 'hero';

  // Work: each project holds, opens into its own build (its layers part and are labelled with its stack), a light
  // runs down from the screen to the data, the build closes, and the next project slides in like a film strip.
  // --d: 0 = showing, 1 = waiting on the right, -1 = gone left. --e: how open the build is. --f: where the light is.
  const wp = Math.max(0, w) / PER;
  const f = Math.min(slides.length - 1, hold(wp, 0.72));
  let cur = 0;
  slides.forEach((el, i) => {
    const d = clamp(i - f, -1, 1); el.style.setProperty('--d', d.toFixed(4));
    if (Math.abs(d) < 0.5) cur = i;
    const fr = wp - i, open = w < 0 ? 0 : seg(fr, 0.04, 0.24) * (1 - seg(fr, 0.56, 0.72));
    const stk = stacks[i]; if (stk) { stk.style.visibility = Math.abs(d) >= 0.999 ? 'hidden' : ''; stk.style.setProperty('--e', open.toFixed(4)); stk.style.setProperty('--f', seg(fr, 0.26, 0.5).toFixed(4)); }
  });
  slides.forEach((el, i) => el.classList.toggle('cur', i === cur));
  rail.forEach((r, i) => r.toggleAttribute('aria-current', i === cur));
}
let latest: FilmDetail | null = null;
if (filmOn) addEventListener('film', (e) => { latest = (e as CustomEvent<FilmDetail>).detail; direct(latest); });
// The 3D arrives after first paint: give it the current state as soon as it is live.
new MutationObserver(() => { if (fig.dataset.scene === 'live' && latest) { for (const k in last) delete last[k]; direct(latest); } }).observe(fig, { attributes: true, attributeFilter: ['data-scene'] });

// The rail jumps to a project.
rail.forEach((r, i) => r.addEventListener('click', (e) => { if (!filmOn) return; e.preventDefault(); e.stopPropagation(); scrollToPx(at('work', i * PER + 0.35 * PER)); }));

// ---- Sheets: project details and the package list grow out of what was clicked.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let open: HTMLDialogElement | null = null;
async function show(d: HTMLDialogElement, from?: Element | null) {
  if (open === d) return;
  if (open) { open.close(); open = null; }
  pause(true); d.showModal(); d.scrollTop = 0; open = d;
  if (reduce || !from) return;
  const r = from.getBoundingClientRect(); if (!r.width) return;
  d.animate([
    { clipPath: `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 14px)`, opacity: 0.6 },
    { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 },
  ], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
  d.querySelector('.sheet-in')?.animate([{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: 120, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
}
function hide(push = true) {
  if (!open) return; const d = open; open = null;
  const done = () => { d.close(); pause(false); };
  if (reduce) done(); else d.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.96)' }], { duration: 220, easing: 'ease-in' }).onfinish = done;
  if (push && location.hash.startsWith('#work/')) history.pushState(null, '', '#work');
}
document.querySelectorAll<HTMLDialogElement>('dialog.sheet').forEach((d) => {
  d.addEventListener('cancel', (e) => { e.preventDefault(); hide(); });
  d.addEventListener('click', (e) => { if (e.target === d) hide(); });
  d.querySelectorAll('[data-close]').forEach((c) => c.addEventListener('click', (e) => {
    const href = (c as HTMLAnchorElement).getAttribute('href'); hide(); if (href?.startsWith('#') && href.length > 1) { e.preventDefault(); setTimeout(() => go(href.slice(1)), 240); }
  }));
});
function openProject(slug: string, from?: Element | null, push = true) {
  const d = document.querySelector<HTMLDialogElement>(`#sheet-${CSS.escape(slug)}`); if (!d) return;
  // Bring the project's slide on screen behind the sheet, so closing it lands there.
  const i = slides.findIndex((s) => s.querySelector(`[data-open="${slug}"]`));
  if (filmOn && i >= 0) scrollToPx(at('work', i * PER + 0.05), true);
  show(d, from);
  if (push) history.pushState(null, '', `#work/${slug}`);
}
document.addEventListener('click', (e) => {
  const o = (e.target as Element).closest<HTMLElement>('[data-open]');
  if (o) { e.preventDefault(); e.stopPropagation(); const slide = o.closest('.slide'); openProject(o.dataset.open!, slide?.querySelector('.shot') || o); return; }
  const s = (e.target as Element).closest<HTMLElement>('[data-sheet]');
  if (s) show(document.querySelector<HTMLDialogElement>(`#sheet-${s.dataset.sheet}`)!, s);
}, true);
addEventListener('popstate', () => { const m = location.hash.match(/^#work\/(.+)$/); if (m) openProject(m[1], null, false); else hide(false); });
const m0 = location.hash.match(/^#work\/(.+)$/);
if (m0) requestAnimationFrame(() => { go('work', true); openProject(m0[1], null, false); });
