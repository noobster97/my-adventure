// The few movements the page shares. All of them stand still for people who prefer less motion.
const less = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => less.matches;
export const OUT = 'cubic-bezier(0.2, 0.8, 0.2, 1)', SPRING = 'cubic-bezier(0.2, 1.5, 0.4, 1)';
export const play = (el: Element, frames: Keyframe[], opts: KeyframeAnimationOptions) => (calm() ? null : el.animate(frames, { fill: 'backwards', easing: OUT, ...opts }));

/** Change a number the way a counter does: only the digits that differ roll over. */
export function roll(el: HTMLElement, text: string) {
  const was = el.dataset.now ?? el.textContent ?? ''; if (was === text) return; el.dataset.now = text; el.textContent = text; if (calm() || !was) return;
  const spans = [...text].map((ch, i) => { const s = document.createElement('span'); s.textContent = ch; s.style.cssText = 'display:inline-block;white-space:pre'; if (ch !== was[was.length - text.length + i]) s.animate([{ transform: 'translateY(0.7em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: (text.length - i) * 28, fill: 'backwards', easing: SPRING }); return s; });
  el.replaceChildren(...spans); setTimeout(() => { if (el.dataset.now === text) el.textContent = text; }, 420 + text.length * 28);
}
/** Run a change to a list, then slide every item from where it was to where it is. */
export function flow(items: () => HTMLElement[], change: () => void) {
  const from = new Map(items().map((e) => [e, e.getBoundingClientRect()])); change();
  for (const e of items()) { const a = from.get(e), b = e.getBoundingClientRect(); if (a && (a.left !== b.left || a.top !== b.top)) play(e, [{ translate: `${a.left - b.left}px ${a.top - b.top}px` }, { translate: '0 0' }], { duration: 420 }); }
}
/** Throw a copy of something across the screen, along an arc, and resolve when it lands. */
export async function toss(what: HTMLElement, a: DOMRect, b: DOMRect, into: HTMLElement, size = 1) {
  if (calm() || !b.width) return; what.inert = true; what.style.cssText += `;position:fixed;left:0;top:0;margin:0;width:${Math.min(b.width, 300)}px;z-index:9;pointer-events:none`; into.append(what);
  const w = what.offsetWidth, h = what.offsetHeight, x0 = a.left + a.width / 2 - w / 2, y0 = a.top - h * 0.4, x1 = b.left + b.width / 2 - w / 2, y1 = b.top + b.height / 2 - h / 2, up = Math.min(y0, y1) - 90, n = 24;
  const path = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return { transform: `translate(${x0 + (x1 - x0) * t}px, ${u * u * y0 + 2 * u * t * up + t * t * y1}px) rotate(${Math.sin(t * Math.PI) * 13 - 4 * u}deg) scale(${0.55 + (size - 0.55) * t + Math.sin(t * Math.PI) * 0.12})` }; });
  await what.animate(path, { duration: 780, easing: 'cubic-bezier(0.45, 0.05, 0.4, 1)' }).finished.catch(() => {}); what.remove();
}
