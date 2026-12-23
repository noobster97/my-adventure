// The ride's controls and paperwork: keys and thumbs in, order slips and shop cards out.
import { $, $$ } from './env';
import * as sound from './sound';
import type { Street } from '../scene/street';
import type { RideEvent } from '../scene/ride';

interface Hooks { named(): string; name(n: string): void; left(): void; quote(): void }
const root = document.documentElement, box = $('#ride'), card = $('#ride-card'), say = $('#ride-say'), way = $('#ride-way');
const shops: { name: string; trade: string; text: string; c: string }[] = JSON.parse($('#ride-shops').textContent!);
let street: Street | null = null, hooks: Hooks, timer = 0, bye = 0, jobs: typeof import('../scene/ride').JOBS;
export const riding = () => !!street;
// The names on the signs, so a slip can be matched to a shop at a glance.
const SIGNS = ['MaiGambar', 'mAIspend', 'Visualizer', 'Koperasi AIMS', 'HADIR!', 'Rumah Kawin MADAD', 'Restoran', 'Gold NOW'];
const called = (i: number) => (i === 8 ? hooks.named() || 'the empty lot' : SIGNS[i]), clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const el = (tag: string, text: string, cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; return e; };

function slip() {
  const r = street!.ride.st, j = jobs[r.job]; $('#ride-no').textContent = `Order ${r.job + 1} of ${jobs.length}`; $('#ride-what').textContent = j.what;
  const a = $('#ride-from'), b = $('#ride-to'); a.textContent = `Pick up at ${called(j.from)}`; b.textContent = `Deliver to ${called(j.to)}`; a.className = r.carrying ? 'was' : 'now'; b.className = r.carrying ? 'now' : '';
}
function live() {
  const r = street!.ride.st; $('#ride-clock').textContent = clock(r.time); way.textContent = `${r.side < 0 ? '↓' : '↑'} ${r.metres} m`; way.hidden = r.done;
}
function shopCard(i: number, verb: string) {
  clearTimeout(bye); card.hidden = true; void card.offsetWidth; card.className = 'card'; const s = shops[i]; card.style.setProperty('--c', s.c);
  const a = el('a', 'See this project', 'btn ink') as HTMLAnchorElement; a.href = $$<HTMLAnchorElement>('.stop .in')[i].href; const row = el('div', '', 'row'), trade = el('p', s.trade, 'trade'); row.append(a); trade.prepend(el('span', `${verb}. `));
  card.replaceChildren(trade, el('h3', s.name), el('p', s.text), row); card.hidden = false; bye = window.setTimeout(() => (card.hidden = true), 6500);
}
function end() {
  clearTimeout(bye); const t = street!.ride.st.time, best = Number(localStorage.getItem('ride-best') || 0), record = !best || t <= best; if (record) try { localStorage.setItem('ride-best', String(t)); } catch { /* private window */ }
  card.className = 'card end'; card.style.removeProperty('--c'); const name = hooks.named(), row = el('div', '', 'row'), hire = el('a', 'Talk to Syafiq', 'btn ink') as HTMLAnchorElement, again = el('button', 'Ride again', 'btn line') as HTMLButtonElement;
  hire.href = '#contact'; hire.onclick = (e) => { e.preventDefault(); stopRide(); $('#contact').scrollIntoView({ behavior: 'instant' }); }; again.onclick = () => { street!.startRide(); begin(); }; if (name) { const b = el('button', 'Get a quote', 'btn ink') as HTMLButtonElement; b.onclick = () => { stopRide(); hooks.quote(); }; hire.className = 'btn line'; row.append(b); } row.append(hire, again);
  const bits: Node[] = [el('h3', name ? `The key is yours, ${name}.` : 'The last parcel is for you.'), el('p', `Five orders in ${clock(t)}${best && !record ? `. Your best is ${clock(best)}` : ''}. ${name ? 'Your customers are already queueing.' : 'It’s the key to the empty lot. What will you call it?'}`)];
  if (!name) { const f = document.createElement('form'), i = document.createElement('input'), b = el('button', 'Open shop', 'btn red'); i.maxLength = 26; i.placeholder = 'Kopi Pak Man'; i.setAttribute('aria-label', 'Your business name'); f.append(i, b); f.onsubmit = (e) => { e.preventDefault(); const v = i.value.trim(); if (!v) return i.focus(); hooks.name(v); sound.play.drop(); end(); }; bits.push(f); }
  card.replaceChildren(...bits, row); card.hidden = false; say.textContent = 'All five orders delivered.';
}
export function onRide(e: RideEvent, at: number) {
  if (!street) return; if (e === 'bump') { sound.play.bump(); navigator.vibrate?.(60); return; }
  if (e === 'done') { box.classList.add('over'); $('.slip').hidden = $('.pads').hidden = $('.how').hidden = true; setTimeout(() => street && end(), 500); return; }
  const r = street.ride.st, j = jobs[r.job]; sound.play[e](); slip(); if (at < 8) shopCard(at, e === 'pick' ? 'Picked up' : r.carrying ? 'Delivered, and a new parcel' : 'Delivered'); say.textContent = r.carrying ? `${e === 'pick' ? 'Picked up' : `Delivered. Next: ${j.what}`}. Take it to ${called(j.to)}.` : `Delivered. Next: ${j.what}, from ${called(j.from)}.`;
}
function begin() { $('.slip').hidden = $('.pads').hidden = $('.how').hidden = false; card.hidden = true; clear(); slip(); live(); $('#ride-what').focus({ preventScroll: true }); }
export async function startRide(s: Street, h: Hooks) {
  if (street) return; ({ JOBS: jobs } = await import('../scene/ride')); street = s; hooks = h; root.classList.add('riding'); box.hidden = false; s.startRide(); begin(); let was = -1;
  timer = window.setInterval(() => { live(); const w = s.ride.storm; if (w !== was) { was = w; s.setRain(w); if (s.ride.st.done) s.soak(); } }, 100);
}
export function stopRide() { if (!street) return; clearInterval(timer); clearTimeout(bye); clear(); const s = street; street = null; root.classList.remove('riding'); box.hidden = card.hidden = true; s.setView({ mode: 'hero' }, 0); s.setRain(0); hooks.left(); }

// ---------------------------------------------------------------- hands
const held = new Set<string>(), KEY: Record<string, string> = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
const apply = () => { if (!street) return; const k = street.ride.keys, h = (n: string) => (held.has(n) ? 1 : 0); k.gas = h('gas'); k.brake = h('brake'); k.steer = h('right') - h('left'); $$('.pad').forEach((p) => p.classList.toggle('held', held.has(p.dataset.key!))); };
const clear = () => { held.clear(); if (street) { const k = street.ride.keys; k.gas = k.brake = k.steer = 0; } $$('.pad').forEach((p) => p.classList.remove('held')); };
addEventListener('keydown', (e) => {
  if (!street) return; if (e.key === 'Escape') return stopRide(); const on = e.target as Element; if (on.closest?.('input') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Space' && !on.closest?.('button, a')) { e.preventDefault(); if (!e.repeat) sound.play.horn(); return; } const k = KEY[e.code]; if (k) { e.preventDefault(); held.add(k); apply(); }
});
addEventListener('keyup', (e) => { const k = KEY[e.code]; if (k && held.delete(k)) apply(); }); addEventListener('blur', () => clear());
$$('.pad').forEach((p) => { const k = p.dataset.key!; p.addEventListener('pointerdown', (e) => { e.preventDefault(); p.setPointerCapture(e.pointerId); if (k === 'horn') sound.play.horn(); held.add(k); apply(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) p.addEventListener(t, () => { held.delete(k); apply(); }); p.addEventListener('contextmenu', (e) => e.preventDefault()); });
$('#ride-off').addEventListener('click', stopRide);
