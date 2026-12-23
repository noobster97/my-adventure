// Connects the page to the street: scrolling walks it, tapping a shop opens its page, and naming the empty lot puts
// the visitor's own business on it. Without WebGL (or with reduced motion) none of this runs and the page is a plain
// list of shops with pictures.
import { $, $$ } from './env';
import type { Street } from '../scene/street';
import type { Kind } from '../data/trades';
import * as sound from './sound';
import { startRide, stopRide, onRide, riding } from './rider';
import { enterShop, inside, gap } from './counter';

const root = document.documentElement, params = new URLSearchParams(location.search);
const canvas = $<HTMLCanvasElement>('#street'), walk = $('#work'), contact = $('#contact'), stops = $$('.stop'), tabs = $$('.dir a');
const small = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
let street: Street | null = null, now = -2, covered = false;

// ---------------------------------------------------------------- your shop
const form = $<HTMLFormElement>('#lot-form'), nameBox = $<HTMLInputElement>('#lot-name'), kindBox = $<HTMLSelectElement>('#lot-kind'), said = $('#lot-said'), share = $<HTMLButtonElement>('#lot-share');
const lot = { name: (params.get('shop') || '').trim().slice(0, 26), kind: (params.get('type') || 'shop') as Kind };
if (![...kindBox.options].some((o) => o.value === lot.kind)) lot.kind = 'shop';
function openLot() {
  street?.setLot(lot.name, lot.kind); nameBox.value = lot.name; kindBox.value = lot.kind;
  const open = !!lot.name; root.classList.toggle('has-shop', open);
  said.textContent = open ? `${lot.name} is on the street.` : ''; share.hidden = !open; $$('[data-inside]').forEach((b) => (b.hidden = !open)); $('.lot .row .btn').textContent = open ? 'Change' : 'Open shop'; measure();
  $('label[for=lot-name]').textContent = open ? 'Open for business. Change the sign any time.' : 'The first lot is empty. What’s your business called?';
  $('#contact-h').textContent = open ? `${lot.name} has the sign. Let’s build the rest.` : 'The first lot is still empty.';
  $<HTMLInputElement>('#cf-shop').value = open ? `${lot.name} (${kindBox.selectedOptions[0].text})` : '';
  const url = new URL(location.href); url.searchParams.delete('shop'); url.searchParams.delete('type'); if (open) { url.searchParams.set('shop', lot.name); url.searchParams.set('type', lot.kind); }
  history.replaceState(history.state, '', url);
}
function goInside() {
  const look = () => street?.setView({ mode: 'inside', ...gap() }, 0.2);
  enterShop(lot.name, lot.kind, { opened() { look(); if (street) { street.start(); setTimeout(() => street?.greet(), 900); } }, greet: (glad) => street?.greet(glad), closed() { onScroll(); measure(); } });
}
$$('[data-inside]').forEach((b) => b.addEventListener('click', goInside)); addEventListener('resize', () => inside() && street?.setView({ mode: 'inside', ...gap() }, 0.2));
form.addEventListener('submit', (e) => { e.preventDefault(); lot.name = nameBox.value.trim(); lot.kind = kindBox.value as Kind; openLot(); if (!lot.name) nameBox.focus(); });
kindBox.addEventListener('change', () => { if (lot.name) form.requestSubmit(); });
share.addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.href.split('#')[0]); share.textContent = 'Link copied'; } catch { share.textContent = 'Copy it from the address bar'; } setTimeout(() => (share.textContent = 'Copy a link to it'), 2400); });

// ---------------------------------------------------------------- scrolling
const progress = () => { const r = walk.getBoundingClientRect(), room = r.height - innerHeight; return Math.min(1, Math.max(0, -r.top / room)) * (stops.length + 0.5); };
function onScroll() {
  if (!root.classList.contains('live')) return;
  const p = progress(), i = p < 0.5 ? -1 : Math.min(stops.length - 1, Math.round(p - 1));
  if (i !== now) {
    now = i; walk.classList.toggle('walking', i >= 0);
    stops.forEach((s, n) => { s.classList.toggle('on', n === i); s.inert = n !== i; }); $('.hero').inert = i >= 0;
    tabs.forEach((t, n) => (n === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')));
  }
  if (!street || riding() || inside()) return; weather(p, false);
  // The canvas sits still behind the page. It stops drawing while the middle sections cover it.
  const endOfWalk = walk.getBoundingClientRect().bottom, contactTop = contact.getBoundingClientRect().top, hidden = endOfWalk <= 0 && contactTop >= innerHeight;
  if (hidden !== covered) { covered = hidden; hidden ? street.stop() : document.hidden || street.start(); }
  if (endOfWalk > 0) street.setView(p < 0.5 ? { mode: 'hero' } : { mode: 'walk', at: Math.max(0, p - 1) }, Math.min(0.88, (p / stops.length) * 0.88));
  else { street.setView({ mode: 'lot' }, 1); weather(p, true); }
}
// ---------------------------------------------------------------- weather
// The afternoon storm comes in around the wedding hall, as it does here, and leaves the road wet for the evening. The
// button overrules it until the visitor walks on far enough for the forecast to change.
const rainBtn = $('#rain'); let forecast = false, asked: boolean | null = null;
function weather(p: number, evening: boolean) {
  const due = !evening && p > 5.6 && p < 8.4; if (due !== forecast) { forecast = due; asked = null; }
  const on = asked ?? forecast; if (street!.raining !== on) street!.setRain(on ? 1 : 0); if (evening) street!.soak(); if ((rainBtn.getAttribute('aria-pressed') === 'true') !== on) { rainBtn.setAttribute('aria-pressed', String(on)); rainBtn.textContent = on ? 'Stop the rain' : 'Make it rain'; }
}
rainBtn.addEventListener('click', () => { asked = !(asked ?? forecast); weather(progress(), false); });
$$('[data-sound]').forEach((b) => b.addEventListener('click', () => { const on = sound.toggle(); $$('[data-sound]').forEach((x) => { x.setAttribute('aria-pressed', String(on)); x.textContent = on ? 'Sound on' : 'Sound'; }); }));
// Tell the camera which part of the screen the words leave free, so the street is framed around them at any size.
function measure() {
  if (!street || inside()) return; const h = innerHeight;
  const stacked = getComputedStyle($('.hero')).gridTemplateColumns.split(' ').length === 1, dir = $('.dir').offsetHeight;
  // On wide screens the play buttons sit under the introduction; on phones they wait until the walk starts.
  const lead = $('.hero .lead'), cta = $('.hero .cta');
  $('.stage').style.setProperty('--fun', `${lead.offsetTop + lead.offsetHeight + 14}px`);
  street.setFrame({
    top: (cta.offsetTop + cta.offsetHeight) / h + 0.02,
    bottom: stacked ? lead.offsetTop / h - 0.05 : 0.91,
    road: (Math.max(...stops.map((s) => s.offsetHeight)) + (dir ? dir + 14 : 0) + 46) / h,
  });
}
addEventListener('scroll', onScroll, { passive: true });
const goTo = (i: number) => { const r = walk.getBoundingClientRect(), room = r.height - innerHeight; scrollTo({ top: scrollY + r.top + (room * (i + 1)) / (stops.length + 0.5), behavior: 'smooth' }); };
tabs.forEach((t, i) => t.addEventListener('click', (e) => { if (root.classList.contains('live')) { e.preventDefault(); goTo(i); } }));
$$('[data-walk]').forEach((a) => a.addEventListener('click', (e) => { if (root.classList.contains('live')) { e.preventDefault(); goTo(Number(a.dataset.walk)); } }));
addEventListener('keydown', (e) => {
  if (riding() || inside() || !root.classList.contains('live') || (e.target as Element).closest('input, select, textarea') || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
  if (walk.getBoundingClientRect().bottom < innerHeight * 0.6) return;
  goTo(Math.max(-1, Math.min(stops.length - 1, now + (e.key === 'ArrowRight' ? 1 : -1))));
});

// ---------------------------------------------------------------- the 3D street
function fallback() { stopRide(); root.classList.remove('live', 'ready'); street?.dispose(); street = null; stops.forEach((s) => (s.inert = false)); $('.hero').inert = false; }
async function boot() {
  const { createStreet } = await import('../scene/street');
  street = await createStreet(canvas, { small, onRide, heard: (what, near) => near > 0.02 && sound.play[what](near) }); (window as any).street = street;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fallback(); });
  openLot(); street.run(2, performance.now() / 1000); measure(); onScroll(); street.start(); root.classList.add('ready');
  new ResizeObserver(() => { street?.resize(); measure(); onScroll(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden || covered ? street?.stop() : street?.start()));
  setInterval(() => { if (street && !covered && !document.hidden) sound.mix(street.falling, riding() ? street.ride.st.speed : null); }, 120); document.addEventListener('visibilitychange', () => (document.hidden ? sound.hush() : sound.unhush()));
  const go = () => startRide(street!, { named: () => lot.name, name(n) { lot.name = n; openLot(); }, left() { onScroll(); measure(); $('#ride-on').focus({ preventScroll: true }); }, inside: goInside });
  $('#ride-on').addEventListener('click', go);
  // Pointing at a shop lifts it; tapping it walks in.
  const stage = $('.stage'), hint = $('.point'); let over = -1, down = { x: 0, y: 0 };
  const under = (e: PointerEvent) => ((e.target as Element).closest('a, button, input, select, label, .paper, .fun') ? -1 : street!.pick(e.clientX, e.clientY));
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return; street!.look((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    const i = under(e); if (i !== over) { over = i; street!.hover(i === 9 ? -1 : i); stage.style.cursor = i >= 0 ? 'pointer' : ''; hint.hidden = i < 0; hint.textContent = i === 9 ? 'Get on and ride' : i === stops.length ? (lot.name ? `Go inside ${lot.name}` : 'This one could be yours') : i >= 0 ? `See ${$('h2', stops[i]).textContent}` : ''; }
    hint.style.translate = `${Math.min(e.clientX + 16, innerWidth - 240)}px ${e.clientY + 18}px`;
  });
  stage.addEventListener('pointerleave', () => { over = -1; street?.hover(-1); hint.hidden = true; });
  stage.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
  stage.addEventListener('click', (e) => {
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return; const i = under(e as PointerEvent); if (i < 0) return;
    if (i === 9) return go(); if (i === stops.length) return lot.name ? goInside() : nameBox.focus(); if (i === now) enter($<HTMLAnchorElement>('.in', stops[i]).href); else goTo(i);
  });
  $$<HTMLAnchorElement>('.stop .in').forEach((a) => a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); enter(a.href); }));
}
let going = false;
function enter(href: string) { if (going) return; going = true; street?.enter(); setTimeout(() => (location.href = href), 420); }
addEventListener('pageshow', (e) => { if (e.persisted) { going = false; street?.enter(false); } });

openLot(); onScroll();
if (root.classList.contains('live')) boot().catch((e) => { console.error(e); fallback(); });
