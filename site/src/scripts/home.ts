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
type Cam = { az: number; el: number; look: number[]; size: number; fit: number; sx: number; sy: number };
const wide = () => innerWidth / innerHeight > 1.1;
const K = {
  hero: (): Cam => (wide() ? { az: 14, el: 30, look: [0, 0, 0], size: 7, fit: 0.5, sx: 0.2, sy: 0.04 } : { az: 14, el: 34, look: [0, 0, 0], size: 7, fit: 1.06, sx: 0, sy: 0.24 }),
  build: (): Cam => (wide() ? { az: 26, el: 22, look: [0, 1.6, 0], size: 7, fit: 0.5, sx: 0.2, sy: 0.02 } : { az: 24, el: 24, look: [0, 1.6, 0], size: 7, fit: 0.86, sx: 0, sy: -0.24 }),
  // Straight down into the screen (it lies flat at the left of the top plate; the body is turned by -0.22 rad).
  dive: (): Cam => ({ az: -12.6, el: 89, look: [-1.72, 0.41, -0.96], size: 2.04, fit: 0.96, sx: 0, sy: 0 }),
  about: (): Cam => (wide() ? { az: 4, el: 48, look: [0, 0, 0], size: 7, fit: 0.48, sx: 0.21, sy: 0.04 } : { az: 4, el: 50, look: [0, 0, 0], size: 7, fit: 0.9, sx: 0, sy: -0.26 }),
};
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  az: a.az + (b.az - a.az) * k, el: a.el + (b.el - a.el) * k, size: a.size + (b.size - a.size) * k, fit: a.fit + (b.fit - a.fit) * k,
  sx: a.sx + (b.sx - a.sx) * k, sy: a.sy + (b.sy - a.sy) * k, look: a.look.map((v, i) => v + (b.look[i] - v) * k),
});
// Where each part sits once the instrument is apart (world units; the body is turned by -0.22 rad). The camera flies
// to each one in turn and zooms in on it.
const PARTS = ['01', '02', '03', '04', '05', '06'];
const PART_LOOK: Record<string, number[]> = {
  '01': [0.4, 1.35, 0.1], '02': [0.13, 2.75, -0.59], '03': [1.3, 2.75, -0.32], '04': [2.47, 2.75, -0.06], '05': [1.04, 2.75, 0.85], '06': [2.21, 2.75, 1.11],
};
const partCam = (id: string): Cam => ({ ...K.build(), look: PART_LOOK[id], size: id === '01' ? 5 : 2.7 });
// A position that holds for most of each step and moves only near its end: n + eased glide.
const hold = (x: number, from = 0.55) => { const n = Math.floor(x); return n + smooth((x - n - from) / (1 - from)); };

// Only send the instrument what changed.
const last: Record<string, string> = {};
function send(type: string, detail: unknown) {
  const key = JSON.stringify(detail); if (last[type] === key) return; last[type] = key;
  fig.dispatchEvent(new CustomEvent(type, { detail }));
}

const slides = [...document.querySelectorAll<HTMLElement>('#work .slide')];
const rail = [...document.querySelectorAll<HTMLAnchorElement>('#work .rail a')];

function direct({ u }: FilmDetail) {
  const b = u.build, w = u.work, a = u.about, c = u.contact;
  // Instrument: comes apart through "how I build", goes back together, then the camera dives into its screen.
  const explode = smooth((b + 0.6) / 1.1) * (1 - smooth((b - 6.75) / 0.45));
  const q = clamp(hold(clamp(b - 1, 0, 5), 0.6), 0, 5), qi = Math.min(4, Math.floor(q)), qf = q - qi;
  const part = b >= 0.85 && b < 6.75 ? PARTS[Math.round(q)] : '';
  let cam: Cam;
  if (a > -0.75) cam = K.about();
  else if (b < 0.4) cam = mix(K.hero(), K.build(), smooth((b + 0.8) / 1.2));
  else if (b < 1) cam = mix(K.build(), partCam('01'), smooth((b - 0.4) / 0.6));
  else if (b < 6.6) cam = mix(partCam(PARTS[qi]), partCam(PARTS[qi + 1]), qf);
  else if (b < 7.05) cam = mix(partCam('06'), K.build(), smooth((b - 6.6) / 0.45));
  else cam = mix(K.build(), K.dive(), smooth((b - 7.05) / 0.95));
  send('camera', cam);
  send('explode', a > -0.75 ? 0 : explode);
  send('part', part);
  // The 3D sits behind every scene. Work opens out of its screen and covers it; About uncovers it again as Services
  // swipes away; Contact's circle covers it. Its opacity follows the scroll, never a timed fade.
  const op = w < 0 ? 1 : a < -0.75 ? 0 : c < -0.75 ? smooth((a + 0.75) / 0.4) : c < 0 ? 1 : 0;
  fig.style.opacity = op.toFixed(3);
  send('visible', op > 0.001);
  // Screen: the idle waveform, "work" during the dive, the year on About.
  if (a > -0.75) {
    const i = clamp(Math.floor(a + 0.15), 0, steps.length - 1), s = steps[i];
    send('install', s.installed);
    send('screen', { year: s.from, role: s.role, org: s.org, note: s.adds.length ? `+ ${s.adds.length} part${s.adds.length > 1 ? 's' : ''} installed` : `${s.installed.length + 1} of 6 parts` });
  } else {
    send('install', ['02', '03', '04', '05', '06']);
    send('screen', b > 7 ? { head: 'WORK', lines: [`+ ${count} projects`, 'live and delivered'] } : { scope: true });
  }
  // Stills (before the 3D is live, or instead of it).
  fig.style.setProperty('--ex', explode.toFixed(3));
  fig.style.setProperty('--dv', smooth((b - 7.05) / 0.95).toFixed(3));
  fig.dataset.at = a > -0.75 ? 'about' : b > -0.4 ? 'build' : 'hero';

  // Work: a film strip. Each project holds, then its screenshot slides out sideways as the next slides in, and the
  // words wipe out upward as the next ones wipe in. --d: 0 = showing, 1 = waiting on the right, -1 = gone left.
  const f = Math.min(slides.length - 1, hold(Math.max(0, w), 0.5));
  let cur = 0;
  slides.forEach((el, i) => {
    const d = clamp(i - f, -1, 1); el.style.setProperty('--d', d.toFixed(4));
    if (Math.abs(d) < 0.5) cur = i;
  });
  slides.forEach((el, i) => el.classList.toggle('cur', i === cur));
  rail.forEach((r, i) => r.toggleAttribute('aria-current', i === cur));
}
let latest: FilmDetail | null = null;
if (filmOn) addEventListener('film', (e) => { latest = (e as CustomEvent<FilmDetail>).detail; direct(latest); });
// The 3D arrives after first paint: give it the current state as soon as it is live.
new MutationObserver(() => { if (fig.dataset.scene === 'live' && latest) { for (const k in last) delete last[k]; direct(latest); } }).observe(fig, { attributes: true, attributeFilter: ['data-scene'] });

// The rail jumps to a project.
rail.forEach((r, i) => r.addEventListener('click', (e) => { if (!filmOn) return; e.preventDefault(); e.stopPropagation(); scrollToPx(at('work', i + 0.05)); }));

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
  if (filmOn && i >= 0) scrollToPx(at('work', i + 0.05), true);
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
