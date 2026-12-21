// Directs the one-page film: turns the scroll position (film events) into what the instrument does, which project
// slide is showing, and opens project sheets.
import type { FilmDetail } from './film';
import { go, at, scrollToPx, pause, filmOn, T as HANDOVER } from './film';

const { steps, count } = (window as any).__home as { steps: { from: string; role: string; org: string; covers: string[]; names: string[] }[]; count: number };
const fig = document.querySelector<HTMLElement>('.stage3d')!;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };

// ---- Camera keyframes (see stage.ts for what each value means). Wide screens put the instrument on the right of the
// words; tall screens put it above or below them.
type Cam = { az: number; el: number; look: number[]; size: number; fit: number; sx: number; sy: number; lock: number; zf: number; zf0: number };
const wide = () => innerWidth / innerHeight > 1.1;
const ZF0 = () => (wide() ? 0.42 : 0.88); // how much of the view the screen fills when the camera sits back from it
const K = {
  hero: (): Cam => (wide() ? { az: 14, el: 30, look: [0, 0, 0], size: 7, fit: 0.5, sx: 0.2, sy: 0.04, lock: 0, zf: 0, zf0: ZF0() } : { az: 14, el: 34, look: [0, 0, 0], size: 7, fit: 1.06, sx: 0, sy: 0.24, lock: 0, zf: 0, zf0: ZF0() }),
  build: (): Cam => (wide() ? { az: 26, el: 22, look: [0, 1.6, 0], size: 7, fit: 0.5, sx: 0.2, sy: 0.02, lock: 0, zf: 0, zf0: ZF0() } : { az: 24, el: 24, look: [0, 1.6, 0], size: 7, fit: 0.86, sx: 0, sy: -0.24, lock: 0, zf: 0, zf0: ZF0() }),
  about: (): Cam => (wide() ? { az: 4, el: 48, look: [0, 0, 0], size: 7, fit: 0.48, sx: 0.21, sy: 0.04, lock: 0, zf: 0, zf0: ZF0() } : { az: 4, el: 50, look: [0, 0, 0], size: 7, fit: 0.9, sx: 0, sy: -0.26, lock: 0, zf: 0, zf0: ZF0() }),
};
// Square above the screen; z 0 = sitting back (the screen fills ZF0 of the view), 1 = inside the screen, its page fills the view.
const onScreen = (base: Cam, z: number): Cam => ({ ...base, lock: 1, zf: z, zf0: ZF0() });
const mix = (a: Cam, b: Cam, k: number): Cam => {
  const o = { ...a } as Cam;
  for (const key of ['az', 'el', 'size', 'fit', 'sx', 'sy', 'lock', 'zf', 'zf0'] as const) o[key] = a[key] + (b[key] - a[key]) * k;
  o.look = a.look.map((v, i) => v + (b.look[i] - v) * k); return o;
};
// How I build: the camera visits each part of the instrument in the order a request travels (screen, logic board,
// memory chips), then the jacks where outside services plug in, then the case, while everything else dims.
// Where each part sits comes from the 3D itself (data-targets); before it is live, rough positions stand in.
const STEP_IDS = ['ui', 'backend', 'data', 'plugs', 'hosting'];
const NL = STEP_IDS.length, E = 1 + NL; // build scene: intro 0..1, steps 1..E, then onto the screen and a pause there (E..E+2)
const ROUGH: Record<string, { c: number[]; s: number }> = { idea: { c: [0.1, 0.42, 0.6], s: 1 }, ui: { c: [-1.6, 2.5, -0.3], s: 2.3 }, backend: { c: [0, 1.4, 0], s: 5.9 }, data: { c: [2.4, 1.5, 0.6], s: 1 }, plugs: { c: [0.1, 2.5, -0.6], s: 1 }, hosting: { c: [0, 0.15, 0], s: 6.2 } };
let targets: Record<string, { c: number[]; s: number }> | null = null;
// Services: the instrument opened up beside the prices. Contact: close on the "Idea in" ball.
const servicesCam = (): Cam => (wide() ? { ...K.build(), az: 22, el: 30, look: [0, 1.5, 0], size: 7.2, fit: 0.42, sx: 0.25, sy: -0.07 } : { ...K.build(), az: 22, el: 32, look: [0, 1.5, 0], size: 7.2, fit: 0.8, sx: 0, sy: -0.25 });
const contactCam = (): Cam => { const t = (targets ?? ROUGH).idea ?? ROUGH.idea; return { ...K.about(), az: 18, el: 46, look: t.c, size: 3.4, fit: wide() ? 0.4 : 0.7, sx: wide() ? 0.25 : 0, sy: wide() ? 0 : -0.26 }; };
// What the estimate has picked (ServicesScene sends it): which parts light up and which cables plug in.
let est: { groups: string[]; plugs: Record<string, number> } = { groups: [], plugs: {} };
addEventListener('estimate', (e) => { est = (e as CustomEvent).detail; if (latest) direct(latest); });
const layerCam = (id: string): Cam => {
  const t = (targets ?? ROUGH)[id] ?? ROUGH[id];
  const size = id === 'hosting' ? 7 : id === 'backend' ? 6.4 : id === 'data' ? 3.6 : Math.max(2.8, t.s * 1.6);
  // The board and the memory sit under everything else: look down on them from higher so the dimmed parts above stay out of the way.
  const el = id === 'hosting' ? 24 : id === 'data' || id === 'backend' ? 58 : 34;
  return { ...K.build(), el, look: t.c, size, fit: wide() ? 0.46 : 0.84, sx: wide() ? 0.24 : 0 };
};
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
const PAGES = ['work'] as const; // only Work lives on the screen: projects are apps and sites, opened there
const pageEl = Object.fromEntries(PAGES.map((id) => [id, document.getElementById(id)!])) as Record<string, HTMLElement>;
const state: Record<string, Page> = { work: { z: 0, s: 1, on: false } };
let quad: number[][] | null = null, quadZ = -1;
// With no live 3D (still images), the page grows from the middle of the view instead.
const pageFrac = () => { const asp = innerWidth / innerHeight; const hh = 0.4, hw = Math.min(hh * asp, 0.99); return (2 * hw) / 2.04; }; // page width / screen width
const fakeQuad = (z: number) => {
  const f0 = ZF0() * pageFrac(), f = f0 * Math.pow(1 / f0, z), W = innerWidth, H = innerHeight, w = W * f, h = H * f, x = (W - w) / 2, y = (H - h) / 2;
  return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
};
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
  full = false; let fullDark = false;
  for (const id of PAGES) {
    const p = state[id], el = pageEl[id];
    if (!p.on || Math.abs(p.s) >= 0.999) { el.style.opacity = '0'; el.style.pointerEvents = 'none'; continue; }
    const q = live && quad ? quad : fakeQuad(p.z);
    const exact = p.z >= 0.999 && q.every(([x, y], i) => Math.abs(x - [0, W, W, 0][i]) < 2 && Math.abs(y - [0, 0, H, H][i]) < 2);
    el.style.opacity = '1';
    el.style.transform = exact ? 'none' : homography(q, W, H);
    // The page sits inside the glass, so it never needs cutting; only a page sliding on or off is cut to its window.
    el.style.clipPath = exact ? 'none' : 'inset(0px)';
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

function direct({ u: raw, t }: FilmDetail) {
  // The moves below are written for a hand-over one screen long; film.ts uses a shorter one, so the part of each
  // scene before it starts (its hand-over, negative) is stretched back to -1..0. Inside a scene nothing changes.
  const u = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v < 0 ? v / HANDOVER : v])) as Record<string, number>;
  // How I build and About play their steps over fewer screens: back to one unit per step for the moves below.
  const SB = Number(document.getElementById('build')?.dataset.scale || 1), SA = Number(document.getElementById('about')?.dataset.scale || 1);
  const b = u.build >= 0 ? u.build / SB : u.build, w = u.work, sv = u.services, a = u.about >= 0 ? u.about / SA : u.about, c = u.contact, press = seg(c, -0.35, -0.05);
  // The row of years on About: the one being shown is highlighted.
  document.querySelectorAll<HTMLElement>('#about .yrs li').forEach((li, i) => li.classList.toggle('on', i === clamp(Math.floor(a + 0.15), 0, steps.length - 1) && a > -0.5));
  for (const id of PAGES) state[id] = { z: 0, s: 1, on: false };
  // Instrument: comes apart through "how I build", goes back together, then the camera settles square above the screen.
  const explode = smooth((b + 0.6) / 1.1) * (1 - smooth((b - (E - 0.3)) / 0.45));
  const q = clamp(hold(clamp(b - 1, 0, NL - 1), 0.6), 0, NL - 1), qi = Math.min(NL - 2, Math.floor(q)), qf = q - qi;
  const layer = b >= 0.85 && b < E - 0.3 ? STEP_IDS[Math.round(q)] : '';
  let cam: Cam;
  if (sv < -1) {
    // Hero → how I build (layer by layer) → onto the screen → into Work.
    if (b < 0.4) cam = mix(K.hero(), K.build(), smooth((b + 0.8) / 1.2));
    else if (b < 1) cam = mix(K.build(), layerCam('ui'), seg(b, 0.4, 1));
    else if (b < E - 0.4) cam = mix(layerCam(STEP_IDS[qi]), layerCam(STEP_IDS[qi + 1]), qf);
    else if (b < E + 0.05) cam = mix(layerCam('hosting'), K.build(), seg(b, E - 0.4, E + 0.05));
    else if (b < E + 0.75) cam = mix(K.build(), onScreen(K.build(), 0), seg(b, E + 0.05, E + 0.75));
    // A pause on the screen: it shows its live "waiting for an idea" animation while the camera eases a little closer.
    else cam = onScreen(K.build(), 0.22 * seg(b, E + 0.75, E + 1.6));
    // Then Work slides onto the screen like a phone changing page, and the camera zooms in until it is the view.
    if (b > E + 1.6) { const z = 0.22 + 0.78 * seg(w, -1, 0); state.work = { z, s: 1 - seg(b, E + 1.6, E + 1.95), on: true }; if (w > -1) cam = onScreen(K.build(), z); }
  } else if (a < -1) {
    // Work → Services: the camera pulls out of the screen, the page slides off the glass, and the camera swings back
    // to the whole instrument, which opens up beside the prices.
    const z1 = 1 - seg(sv, -1, -0.62), sw = seg(sv, -0.62, -0.45);
    state.work = { z: z1, s: -sw, on: sv < -0.45 };
    // Out of the screen, then straight up until the whole instrument is small in view, then round to the side view:
    // the instrument stays in frame the whole way.
    const high = { ...onScreen(servicesCam(), 0), zf0: 0.16 };
    cam = sv < -0.45 ? onScreen(servicesCam(), z1) : sv < -0.25 ? mix(onScreen(servicesCam(), 0), high, seg(sv, -0.45, -0.25)) : mix(high, servicesCam(), seg(sv, -0.25, 0.05));
  } else if (c < -1) {
    // Services → About: the words wipe away and the camera swings round as the instrument closes.
    cam = mix(servicesCam(), K.about(), seg(a, -0.9, -0.1));
  } else {
    // About → Contact: the camera goes to the "Idea in" ball and presses it.
    cam = mix(K.about(), contactCam(), seg(c, -0.9, -0.15));
  }
  if (lensDive) cam = lensCam(); // the lens was pressed: the camera dives into it before the simple view opens
  send('camera', cam);
  // The key of the section you are in stays lit; the level bars show how far through the site you are; the ball
  // pulses on the opening screen.
  const KEY: Record<string, number> = { build: 0, work: 1, top: 2, services: 3, about: 4, contact: 5 };
  const here = c > -0.5 ? 'contact' : a > -0.5 ? 'about' : sv > -0.5 ? 'services' : w > -0.5 ? 'work' : b > -0.5 ? 'build' : 'top';
  send('key-on', KEY[here] ?? -1);
  send('progress', +clamp(t / (window as any).__filmTotal || 0).toFixed(3));
  send('hint', b < -0.4);
  document.getElementById('build')!.style.setProperty('--veil', (seg(b, 0.3, 0.9) * (1 - seg(b, E + 0.5, E + 0.75))) /* stays behind the words until "N projects…" has gone */.toFixed(3));
  const open = sv < -1 ? explode : 0; // Services shows it assembled; parts not picked hover above (see 'build')
  send('explode', c > -1 ? 0 : open);
  send('part', '');
  // How I build: the part being explained. Services: what the estimate has picked (nothing picked: all of it).
  // About: the case is always there; the rest lights up as each job added it.
  const year = steps[clamp(Math.floor(a + 0.15), 0, steps.length - 1)];
  const inServices = sv > -0.45 && a < -0.6;
  const lit = sv < -1 ? layer : inServices ? ['case', ...est.groups] : a > -1 && c < -0.5 ? ['hosting', ...year.covers] : '';
  send('layer', lit);
  // Services builds the instrument as packages are picked: what is not picked hovers above the empty case.
  const buildK = sv < -1 || a > -0.4 ? 0 : seg(sv, -0.2, 0.08) * (1 - seg(a, -0.9, -0.45));
  const picked = new Set(est.groups);
  send('build', { k: +buildK.toFixed(3), on: { ui: picked.has('ui'), plugs: picked.has('plugs'), backend: picked.has('backend'), data: picked.has('data'), hosting: picked.has('hosting') } });
  // Cables plug into the jacks on the Integrations step, for what the estimate picked, and on About once a job added them.
  const tour = sv < -1 ? seg(b, NL - 1.02, NL - 0.55) * (1 - seg(b, E - 0.35, E - 0.05)) : 0;
  const about = a > -1 && c < -0.5 && year.covers.includes('plugs') ? seg(a, -0.4, 0) : 0;
  const plug = (id: string) => +Math.max(tour, inServices ? est.plugs[id] ?? 0 : 0, id === 'pay' ? about : 0).toFixed(3);
  send('plugs', { pay: plug('pay'), ai: plug('ai'), alert: plug('alert') });
  // Contact: the ball presses down as the camera arrives.
  send('press', +press.toFixed(3));
  // Words beside the instrument wipe in as the camera arrives and away as it leaves.
  document.getElementById('services')!.style.setProperty('--sw', (seg(sv, -0.06, 0.12) * (1 - seg(a, -1, -0.7))).toFixed(3));
  document.getElementById('contact')!.style.setProperty('--sw', seg(c, -0.25, 0.05).toFixed(3));
  placePages();
  // Words on About wipe in as the camera arrives and out as it leaves.
  document.getElementById('about')!.style.setProperty('--aw', (seg(a, -0.3, 0.05) * (1 - seg(c, -1, -0.78))).toFixed(3));
  // Screen: the idle waveform, the year on About.
  // The year shows on the glass only once no page is on it (no half-hidden text beside a page).
  if (a > -0.42 && c < -0.35) {
    const i = clamp(Math.floor(a + 0.15), 0, steps.length - 1), s = steps[i];
    send('screen', { year: s.from, role: s.role, org: s.org, note: s.names.length ? s.names.join(' · ') : '' });
  } else {
    const onGlass = PAGES.some((id) => state[id].on && Math.abs(state[id].s) < 1);
    send('screen', onGlass ? { head: '', lines: [] } : press > 0.5 ? { head: 'IDEA IN', lines: ['+ received', '', '~ I reply within a day'] } : { scope: true });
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
    const grid = el.querySelector<HTMLElement>('.grid'); if (grid) grid.style.visibility = Math.abs(d) >= 0.999 ? 'hidden' : ''; // waiting off screen
    const stk = stacks[i]; if (stk) { stk.style.visibility = Math.abs(d) >= 0.999 ? 'hidden' : ''; stk.style.setProperty('--e', open.toFixed(4)); stk.style.setProperty('--f', seg(fr, 0.26, 0.5).toFixed(4)); }
  });
  slides.forEach((el, i) => el.classList.toggle('cur', i === cur));
  rail.forEach((r, i) => r.toggleAttribute('aria-current', i === cur));
}
let latest: FilmDetail | null = null;
if (filmOn) addEventListener('film', (e) => { latest = (e as CustomEvent<FilmDetail>).detail; direct(latest); });
// The 3D arrives after first paint: give it the current state as soon as it is live.
new MutationObserver(() => { if (fig.dataset.targets && !targets) targets = JSON.parse(fig.dataset.targets); if (fig.dataset.scene === 'live' && latest) { for (const k in last) delete last[k]; direct(latest); } }).observe(fig, { attributes: true, attributeFilter: ['data-scene', 'data-targets'] });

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

// ---- The instrument's controls (stage.ts tells us what was pressed). Each shows on the instrument first, then the
// page follows with one continuous move, never a jump.
let lensDive = false;
const lensCam = (): Cam => { const t = (targets ?? ROUGH).lens ?? { c: [2.4, 0.42, 0.6], s: 1 }; return { ...K.about(), az: 10, el: 62, look: t.c, size: 0.5, fit: 0.9, sx: 0, sy: 0 }; };
const startProject = () => go('contact', false, () => document.querySelector<HTMLTextAreaElement>('#cf-msg')?.focus({ preventScroll: true }));
const openAt = (slug: string) => {
  // Glide to the project in Work (its own slide, or the "More projects" grid), then its view grows open out of it.
  const i = Math.max(0, slides.findIndex((s) => s.querySelector(`[data-open="${slug}"]`))), slide = slides[i];
  scrollToPx(at('work', i * PER + 0.05), false, () => openProject(slug, slide?.querySelector(`.shot[data-open="${slug}"], [data-open="${slug}"] .mshot`) || slide, true));
};
addEventListener('instrument', (e) => {
  const d = (e as CustomEvent).detail as { type: string; to?: string; slug?: string; i?: number; on?: boolean };
  if (d.type === 'go' && d.to) {
    go(d.to.replace(/^.*#/, ''));
  } else if (d.type === 'idea') setTimeout(startProject, 900); // after the ball sinks and the board lights up
  else if (d.type === 'project' && d.slug != null) openAt(d.slug);
  else if (d.type === 'ports') scrollToPx(at('build', 4.4 * Number(document.getElementById('build')?.dataset.scale || 1)));
  else if (d.type === 'simple') {
    lensDive = true; if (latest) direct(latest);
    const u = new URL(location.href); u.searchParams.set('film', 'off'); setTimeout(() => location.assign(u.href), 950);
  } else if (d.type === 'sound') document.querySelectorAll<HTMLButtonElement>('[data-sound]').forEach((b) => { b.setAttribute('aria-pressed', String(!!d.on)); b.textContent = d.on ? 'Sound on' : 'Sound off'; });
});
// The hero's "Start a project" does what the ball does: the ball sinks, the board lights up, then on to Contact.
document.querySelectorAll<HTMLAnchorElement>('[data-start]').forEach((a) => a.addEventListener('click', (e) => {
  if (!filmOn) return; e.preventDefault(); e.stopPropagation();
  if (fig.dataset.scene === 'live') { fig.dispatchEvent(new Event('idea')); setTimeout(startProject, 900); } else startProject();
}, true));
// Ordinary buttons for the same things (keyboard, screen readers, anyone who would rather not use the 3D).
document.querySelectorAll<HTMLButtonElement>('[data-sound]').forEach((b) => b.addEventListener('click', () => fig.dispatchEvent(new CustomEvent('sound', { detail: b.getAttribute('aria-pressed') !== 'true' }))));
