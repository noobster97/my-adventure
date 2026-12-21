// The one-page "film". Every <section class="scene"> becomes a full-screen layer that stays in place; scrolling plays
// the film instead of sliding the page. A scene holds for data-len screens of scrolling, then zooms out as the next
// one zooms in. Inside a scene, [data-at="a,b"] elements are "on" between a and b screens into the scene.
//
// Sections marked .flow (Services, About, Contact) are not part of the film: they come after it as an ordinary page.
// When the film ends, its last scene and the instrument scroll up with the page and the first .flow section follows.
//
// Without JavaScript, with reduced motion, or with ?film=off, none of this runs: the scenes are ordinary sections in
// one scrolling page and every word and link is still there.
//
// Each frame sends a 'film' event on window: { t, vh, u: { [sceneId]: screens into that scene } }.
import Lenis from 'lenis';

type Step = { el: HTMLElement; a: number; b: number };
type Scene = { pan?: number; el: HTMLElement; id: string; frame: HTMLElement; min: number; len: number; start: number; anchor: number; steps: Step[]; dark: boolean; bg: number[] };
export type FilmDetail = { t: number; vh: number; u: Record<string, number>; past: number; at: string };

export const T = 0.55; // screens of scrolling for one scene to hand over to the next
const q = new URLSearchParams(location.search).get('film');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const filmOn = q !== 'off' && (!reduce || q === 'on');

const root = document.documentElement;
const main = document.querySelector<HTMLElement>('main.film');
const scenes: Scene[] = [];
const flows: HTMLElement[] = [];
let vh = innerHeight, vw = innerWidth, total = 0, past = -1, lenis: Lenis | null = null, current: Scene | null = null;

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

if (main && filmOn) {
  root.classList.add('film');
  for (const el of main.querySelectorAll<HTMLElement>(':scope > .scene')) {
    const steps = [...el.querySelectorAll<HTMLElement>('[data-at]')].map((s) => { const [a, b] = s.dataset.at!.split(',').map(Number); return { el: s, a, b }; });
    scenes.push({ el, id: el.id, frame: el.querySelector<HTMLElement>('.frame') || el, min: Number(el.dataset.len || 1), len: 1, start: 0, anchor: Number(el.dataset.anchor || 0), steps, dark: el.dataset.tone === 'dark', bg: hex(el.dataset.bg || '#dde6ee') });
  }
  flows.push(...main.querySelectorAll<HTMLElement>(':scope > .flow'));
  // The film's scroll length sits between the scenes and the ordinary sections after them.
  const spacer = document.createElement('div'); spacer.className = 'film-track'; spacer.setAttribute('aria-hidden', 'true'); main.insertBefore(spacer, flows[0] ?? null);

  function layout() {
    const keep = total && scrollY <= total * vh ? scrollY / (total * vh) : 0; // past the film the page just scrolls
    vh = innerHeight; vw = innerWidth; let s = 0;
    for (const sc of scenes) {
      // A frame taller than the screen pans upward while its scene holds, so long content (the estimate on a phone) still fits.
      sc.frame.style.transform = '';
      const over = Math.max(0, sc.frame.scrollHeight - vh) / vh;
      sc.len = Math.max(sc.min, over ? over + 0.8 : 0);
      sc.el.dataset.over = String(over * vh);
      sc.start = s; s += sc.len + T;
    }
    total = s - T; (window as any).__filmTotal = total;
    spacer.style.height = `${(total + 1) * vh}px`;
    lenis?.resize(); // the smooth scroller must know the new length at once, or early glides stop at the top
    // Keep the same place in the film; skip tiny corrections so a glide in progress is not interrupted.
    const to = keep * total * vh;
    if (keep && Math.abs(to - scrollY) > 2) lenis ? lenis.scrollTo(to, { immediate: true, force: true }) : scrollTo(0, to);
    render();
  }

  function render() {
    const t = scrollY / vh, u: Record<string, number> = {};
    let best = 0, bg = [0, 0, 0], wsum = 0;
    for (const [i, sc] of scenes.entries()) {
      const k = t - sc.start; u[sc.id] = k;
      const ease = (x: number) => x * x * (3 - 2 * x);
      const enter = i === 0 ? 1 : ease(clamp((k + T) / T)), leave = i === scenes.length - 1 ? 0 : ease(clamp((k - sc.len) / T));
      const vis = enter * (1 - leave);
      const st = sc.el.style;
      st.setProperty('--enter', enter.toFixed(4)); st.setProperty('--leave', leave.toFixed(4)); st.setProperty('--p', clamp(k / sc.len).toFixed(4));
      sc.el.classList.toggle('shown', vis > 0.001);
      const over = Number(sc.el.dataset.over);
      const pan = over ? over * clamp((k - 0.4) / (sc.len - 0.8)) : 0;
      if (over) sc.frame.style.transform = `translate3d(var(--sx, 0px), ${(-pan).toFixed(1)}px, 0)`;
      sc.pan = pan;
      for (const s of sc.steps) {
        const on = k >= s.a && k < s.b;
        s.el.classList.toggle('on', on); s.el.classList.toggle('past', k >= s.b);
        s.el.style.setProperty('--s', clamp((k - s.a) / (s.b - s.a)).toFixed(4));
      }
      if (vis > best) { best = vis; current = sc; }
      bg = bg.map((c, j) => c + sc.bg[j] * vis); wsum += vis;
    }
    for (const sc of scenes) sc.el.classList.toggle('cur', sc === current);
    // A page taller than the screen scrolls up under the header: give the header that page's colour meanwhile.
    const panning = (current?.pan ?? 0) > 4;
    root.toggleAttribute('data-pan', panning);
    if (panning) root.style.setProperty('--pan-bg', current!.el.dataset.panbg || 'transparent');
    root.style.setProperty('--film-bg', `rgb(${bg.map((c) => Math.round(c / (wsum || 1))).join(',')})`);
    // After the film: its last scene and the instrument move up with the page, so the next section follows on
    // without a cut; once they are off screen they are not drawn at all.
    const p = Math.max(0, scrollY - total * vh);
    if (p !== past) {
      past = p; const y = p ? `0 ${(-p).toFixed(1)}px` : '';
      for (const sc of scenes) sc.el.style.translate = y;
      const fig = document.querySelector<HTMLElement>('.stage3d'); if (fig) fig.style.translate = y;
      root.toggleAttribute('data-past', p > vh - 2);
    }
    let at = current?.id ?? '';
    for (const f of flows) if (f.getBoundingClientRect().top < vh * 0.45) at = f.id;
    root.dataset.tone = at === current?.id && current?.dark && p < vh * 0.9 ? 'dark' : 'light';
    document.querySelectorAll<HTMLAnchorElement>('[data-nav]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === at));
    dispatchEvent(new CustomEvent<FilmDetail>('film', { detail: { t, vh, u, past: p, at } }));
  }

  // Smooth scrolling (wheel and trackpad; touch keeps the phone's own momentum).
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1.15, autoRaf: true, anchors: false });
  lenis.on('scroll', render);
  let rt = 0;
  addEventListener('resize', () => {
    // Phone address bars change the height a little while scrolling; only re-layout for real size changes.
    if (innerWidth === vw && Math.abs(innerHeight - vh) < 140) return;
    clearTimeout(rt); rt = window.setTimeout(layout, 120);
  });
  document.fonts.ready.then(layout);
  layout();

  // Links to a scene (#work, #services ...) glide there, playing the film on the way.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href*="#"]'); if (!a || a.target) return;
    const u = new URL(a.href, location.href), doc = (p: string) => p.replace(/index\.html$/, '');
    if (doc(u.pathname) !== doc(location.pathname)) return;
    const id = u.hash.slice(1).split('/')[0]; if (!known(id)) return;
    e.preventDefault(); go(id); history.replaceState(null, '', u.hash === '#top' ? location.pathname : u.hash);
  });
  addEventListener('hashchange', () => go(location.hash.slice(1).split('/')[0]));
  // Keyboard users: focusing something in another scene brings that scene (and that step) on screen.
  document.addEventListener('focusin', (e) => {
    const el = e.target as HTMLElement, sc = scenes.find((s) => s.el.contains(el)); if (!sc || el.closest('dialog')) return;
    const step = sc.steps.find((s) => s.el.contains(el));
    const at = sc.start + (step ? Math.max(step.a, 0) + (step.b - Math.max(step.a, 0)) * 0.4 : Math.min(sc.anchor, sc.len));
    if (sc !== current || (step && !step.el.classList.contains('on'))) lenis!.scrollTo(at * vh, { immediate: true, force: true });
  });
  const first = location.hash.slice(1).split('/')[0];
  if (first && known(first)) requestAnimationFrame(() => go(first, true));
}

function known(id: string) { return scenes.some((s) => s.id === id) || flows.some((f) => f.id === id); }
/** Glide to a scene or a section after the film (or jump with now = true). */
export function go(id: string, now = false, done?: () => void) {
  const sc = scenes.find((s) => s.id === id), fl = flows.find((f) => f.id === id);
  if (!sc && !fl) return;
  if (!lenis) { (sc?.el ?? fl!).scrollIntoView(); done?.(); return; }
  const to = sc ? (sc.start + Math.min(sc.anchor, sc.len)) * vh : fl!.getBoundingClientRect().top + scrollY, dist = Math.abs(to - scrollY) / vh;
  lenis.scrollTo(to, { immediate: now, force: true, duration: Math.min(2, 0.8 + dist * 0.07), easing: (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2), onComplete: done ? () => done() : undefined });
}
/** Scroll position (in px) for a point inside a scene, in screens from its start. */
export function at(id: string, k: number) { const sc = scenes.find((s) => s.id === id); return sc ? (sc.start + k) * vh : 0; }
export const scrollToPx = (px: number, now = false, done?: () => void) => {
  if (!lenis) { scrollTo({ top: px }); done?.(); return; }
  const dist = Math.abs(px - scrollY) / vh;
  lenis.scrollTo(px, { immediate: now, force: true, duration: now ? 0 : Math.min(2.2, 0.9 + dist * 0.07), easing: (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2), onComplete: done ? () => done() : undefined });
  if (now) done?.();
};
export const lenOf = (id: string) => scenes.find((s) => s.id === id)?.len ?? 1;
export const pause = (on: boolean) => (on ? lenis?.stop() : lenis?.start());
(window as any).__film = { go, at, scenes, flows };
