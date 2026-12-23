// The quote, start to finish: name the shop, answer five questions while it gets built, read the price, and hand the
// paper to the courier. What the visitor sends really reaches Syafiq's inbox; the ride takes as long as a short song
// and can be skipped. Without 3D the same questions work on a plain background and the ride is left out.
import { $, $$, RM } from './env';
import { calm, play, roll, OUT, SPRING } from './motion';
import { asText, onOrder, order, pick, stepper, total } from './order';
import { post, waLink } from './contact';
import * as sound from './sound';
import type { Street } from '../scene/street';
import type { Kind } from '../data/trades';

interface Hooks { street: Street | null; lot: { name: string; kind: Kind }; named(name: string, kind: Kind): void; opened(): void; closed(): void }
const root = document.documentElement, box = $<HTMLDialogElement>('#quote'), form = $<HTMLFormElement>('#q-form'), trip = $('#q-trip'), say = $('#q-say'), next = $<HTMLButtonElement>('#q-next'), back = $<HTMLButtonElement>('#q-back'), oops = $('#q-oops');
const steps = $$('[data-step]', box), names = steps.map((s) => s.dataset.step!), nameBox = $<HTMLInputElement>('#q-name'), who = $<HTMLInputElement>('#q-who'), reach = $<HTMLInputElement>('#q-reach'), note = $<HTMLTextAreaElement>('#q-note');
const shops: { name: string }[] = JSON.parse($('#ride-shops').textContent!);
/** Where the camera stands for each question, so it leans towards whatever is about to be built. */
const YAW: Record<string, number> = { shop: 0.02, websites: -0.24, systems: 0.16, mobile: -0.36, add: -0.12, care: -0.44, paper: -0.2, reply: -0.3 };
let hooks: Hooks, at = 0, opener: HTMLElement | null = null, sending = 0;
export const quoting = () => box.open;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), kind = () => $<HTMLInputElement>('[name=q-kind]:checked', box)?.value as Kind | undefined;

/** Tell the street how much room the questions leave, and look at the shop. */
function look() {
  const s = hooks.street; if (!s || trip.hidden === false) return; const W = innerWidth, H = $('#street').clientHeight || innerHeight, d = $('.desk', box), r = { left: d.offsetLeft, top: d.getBoundingClientRect().top }, side = r.left > W * 0.3, step = names[at];
  s.setView({ mode: 'quote', yaw: YAW[step], near: step === 'shop' ? side : step === 'paper' && !side && W <= 600, ...(side ? { x: r.left / 2 / W, w: (r.left - 40) / W, top: 0.05, bottom: (innerHeight / H) * 0.9 } : { x: 0.5, w: 0.94, top: 14 / H, bottom: (r.top - 16) / H }) }, 0.12);
}
function show(to: number, focus = true) {
  const from = at; at = Math.max(0, Math.min(steps.length - 1, to)); const s = steps[at]; steps.forEach((x) => (x.hidden = x !== s)); $('.ask', box).scrollTop = 0; box.dataset.at = names[at]; form.style.setProperty('--at', String(at / (steps.length - 1)));
  if (from !== at) play(s, [{ transform: `translateX(${at > from ? 46 : -46}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380 });
  back.hidden = at === 0; label(); look(); if (focus) $('h2', s).focus({ preventScroll: true });
}
function label() { const s = names[at], any = !!$(':checked', steps[at]); next.textContent = s === 'reply' ? 'Send it' : s === 'paper' ? (order().lines.length ? 'Proceed' : 'Choose something') : s === 'shop' || any ? 'Next' : 'Skip'; }

// ---------------------------------------------------------------- the order, on screen and on the shop
let seen = new Set<string>();
const row = (a: string, b: string, small = '') => { const li = document.createElement('li'), l = document.createElement('span'), r = document.createElement('span'); l.textContent = a; r.textContent = b; if (small) { const t = document.createElement('small'); t.textContent = small; l.append(t); } li.append(l, r); return li; };
onOrder(() => {
  const o = order(); $$<HTMLInputElement>('[data-pick]', box).forEach((i) => { const id = i.dataset.pick!, l = o.lines.find((x) => x.id === id), opt = i.closest('.opt')!; i.checked = !!l; opt.querySelector('.qty')?.remove(); if (l?.many) $('.n', opt).append(stepper(l)); });
  roll($('#q-sum'), total(o)); $('#q-sum-label').textContent = o.month ? `Plus ${RM(o.month)} a month` : 'Your total';
  $('#q-lines').replaceChildren(...(o.lines.length ? o.lines.map((l) => row(l.name + (l.n > 1 ? ` x ${l.n}` : ''), RM(l.sum) + (l.monthly ? '/mo' : ''), l.time && `About ${l.time}`)) : [row('Nothing chosen yet.', '')]));
  $('#q-total').textContent = total(o); $('#q-half').textContent = RM(o.once / 2); $('#q-mon-row').hidden = !o.month; $('#q-mon').textContent = RM(o.month) + '/mo'; label();
  if (hooks) build(); seen = new Set(o.lines.map((l) => l.id));
});
function build() { const o = order(), s = hooks.street; if (!s) return; s.setOrder(o.lines.map((l) => l.id), o.lines.find((l) => l.id === 'addon-page')?.n ?? 1); if (o.lines.some((l) => !seen.has(l.id))) s.greet(o.lines.length % 2 === 0); look(); }
box.addEventListener('change', (e) => {
  const i = e.target as HTMLInputElement; if (i.dataset.pick) { pick(i.dataset.pick, i.checked); const l = order().lines.find((x) => x.id === i.dataset.pick); say.textContent = `${l ? 'Added' : 'Removed'}. Total ${total(order())}.`; }
  if (i.name === 'q-kind') hooks.named(nameBox.value.trim() || hooks.lot.name || 'My shop', i.value as Kind), nameBox.value ||= hooks.lot.name, label();
});
let typing = 0; nameBox.addEventListener('input', () => { clearTimeout(typing); typing = window.setTimeout(() => { if (nameBox.value.trim()) hooks.named(nameBox.value.trim(), kind() || hooks.lot.kind); }, 650); });

// ---------------------------------------------------------------- opening, moving, closing
/** `where` is a step's name, or nothing to start where it makes sense. */
export function openQuote(where: string | undefined, h: Hooks) {
  hooks = h; opener = document.activeElement as HTMLElement; nameBox.value = h.lot.name; const k = $<HTMLInputElement>(`[name=q-kind][value=${h.lot.kind}]`, box); k.checked = true;
  root.classList.add('quoting'); trip.hidden = true; form.hidden = false; form.style.opacity = ''; oops.textContent = ''; box.showModal(); h.opened(); h.street?.onLand(() => { sound.play.build(); navigator.vibrate?.(12); });
  play(form, [{ transform: innerWidth > 900 ? 'translateX(60px)' : 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460 });
  at = -1; show(where ? names.indexOf(where) : h.lot.name ? 1 : 0); if (!where && !h.lot.name) nameBox.focus({ preventScroll: true }); build(); fillPaper();
}
box.addEventListener('close', () => {
  sending++; root.classList.remove('quoting'); hooks.street?.setView({ mode: 'hero' }, 0); hooks.closed(); const o = opener; opener = null; setTimeout(() => { if (!box.open && document.activeElement === document.body) o?.focus({ preventScroll: true }); }, 360); // the page is still fading back in
});
$('#q-close').addEventListener('click', () => box.close()); back.addEventListener('click', () => show(at - 1)); addEventListener('resize', () => box.open && look());
function fillPaper() { $('#q-for').textContent = hooks.lot.name ? `For ${hooks.lot.name}` : 'For your business'; $('#q-date').textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
const letter = () => [`Hi Syafiq, I made this quote on your site${hooks.lot.name ? ` for ${hooks.lot.name}` : ''}:`, asText(order()), note.value.trim() && `Note: ${note.value.trim()}`, who.value.trim() && `From: ${who.value.trim()}`].filter(Boolean).join('\n');
for (const ev of ['pointerenter', 'focus', 'click']) $('#q-wa').addEventListener(ev, () => { $('#q-wa').dataset.wa = letter(); $<HTMLAnchorElement>('#q-wa').href = waLink(letter()); });
form.addEventListener('submit', (e) => {
  e.preventDefault(); const s = names[at];
  if (s === 'shop') { const n = nameBox.value.trim(); clearTimeout(typing); if (!n) { nameBox.focus(); play(nameBox, [{ translate: '-7px' }, { translate: '7px' }, { translate: '-4px' }, { translate: '0' }], { duration: 260 }); return; } if (n !== hooks.lot.name || kind() !== hooks.lot.kind) hooks.named(n, kind() || 'shop'); }
  if (s !== 'reply') { fillPaper(); return s === 'paper' && !order().lines.length ? show(1) : show(at + 1); }
  const bad = !who.value.trim() ? who : !/^\S+@\S+\.\S+$|^[+\d][\d\s()-]{7,}$/.test(reach.value.trim()) ? reach : null; [who, reach].forEach((i) => i.toggleAttribute('aria-invalid', i === bad));
  if (bad) { oops.textContent = bad === who ? 'Please add your name.' : 'Please add a WhatsApp number or an email, so I can reply.'; bad.setAttribute('aria-invalid', 'true'); bad.focus(); return; } oops.textContent = ''; if ($<HTMLInputElement>('#q-trap').value) return; send();
});

// ---------------------------------------------------------------- the delivery
const way = $('#q-way'), env = $('.env', trip), done = $('#q-done');
async function send() {
  const me = ++sending, o = order(), to = reach.value.trim(), mail = to.includes('@'), still = () => me === sending && box.open;
  const sent = post({ subject: `Quote: ${hooks.lot.name || who.value.trim()} · ${total(o)}`, name: who.value.trim(), ...(mail ? { email: to } : { phone: to }), shop: `${hooks.lot.name} (${hooks.lot.kind})`, message: `${asText(o)}${note.value.trim() ? `\n\nNote: ${note.value.trim()}` : ''}` }).then(() => true, () => false);
  trip.hidden = false; done.hidden = true; way.hidden = false; way.textContent = 'Sending your quote'; const s = hooks.street, skip = $('#q-skip'); skip.hidden = true;
  if (s && !calm()) {
    let here = () => {}, there = () => {}; const come = new Promise<void>((r) => (here = r)), arrive = new Promise<void>((r) => (there = r));
    s.courier.call((e, i) => { if (e === 'here') { sound.play.horn(); here(); } else if (e === 'past') way.textContent = `Passing ${shops[i].name}`; else there(); }); s.setView({ mode: 'courier' }, 0.12);
    await Promise.all([fold(), come]); if (!still()) return; await hand(s); if (!still()) return;
    way.textContent = 'On the way'; s.courier.go(); skip.hidden = false; skip.onclick = () => s.courier.skip(); await arrive; if (!still()) return; skip.hidden = true; way.textContent = 'Syafiq’s place'; await wait(250); await deliver(s); if (!still()) return;
  } else form.hidden = true;
  const ok = await sent; if (!still()) return; if (ok) sound.play.drop(); else sound.play.bump(); if (s && !calm()) await wait(550); if (still()) finish(ok, to);
}
/** The quote leaves the desk, goes into an envelope, and gets its stamp. */
async function fold() {
  const p = $('.ask', box).getBoundingClientRect(), top = p.top, h = p.height; $('.letter span', env).textContent = total(order()); $('.by b', env).textContent = hooks.lot.name || who.value.trim();
  env.hidden = false; env.style.opacity = '1'; env.getAnimations({ subtree: true }).forEach((a) => a.cancel()); const l = $('.letter', env), f = $('.flap', env), turn = $('.turn', env), st = $('.stamp', env) as unknown as SVGElement, b = l.getBoundingClientRect(), dx = p.left + p.width / 2 - b.left - b.width / 2, dy = top + h / 2 - b.top - b.height / 2, go = (el: Element, k: Keyframe[], duration: number, easing = OUT) => el.animate(k, { duration, easing, fill: 'both' }).finished;
  void form.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished.then((a) => { form.hidden = true; a.cancel(); });
  st.animate([{ opacity: 0 }], { fill: 'forwards' }); f.animate([{ transform: 'translateZ(-0.5px) rotateX(180deg)' }], { fill: 'forwards' });
  for (const part of [$('.back', env), $('.pocket', env), f]) part.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 160, fill: 'both' });
  await go(l, [{ transform: `translate(${dx}px, ${dy}px) scale(${p.width / b.width}, ${h / b.height})` }, { transform: 'translateY(-78%) scale(1)' }], 620, 'cubic-bezier(0.5, 0, 0.2, 1)');
  await go(l, [{ transform: 'translateY(-78%)' }, { transform: 'translateY(0)' }], 340); await go(f, [{ transform: 'translateZ(-0.5px) rotateX(180deg)' }, { transform: 'translateZ(0.6px) rotateX(0)' }], 260);
  await go(turn, [{ transform: 'rotateY(0)' }, { transform: 'rotateY(180deg)' }], 420, 'cubic-bezier(0.4, 0, 0.2, 1)');
  setTimeout(() => sound.play.stamp(), 110); await go(st, [{ transform: 'scale(2.4) rotate(14deg)', opacity: 0 }, { transform: 'scale(1) rotate(4deg)', opacity: 1 }], 240, 'cubic-bezier(0.6, 0, 0.9, 0.5)'); play(env, [{ translate: '0 0' }, { translate: '0 6px' }, { translate: '0 0' }], { duration: 160 }); await wait(420);
}
/** Into the green box on the back of the kapcai, in an arc. */
async function hand(s: Street) {
  const a = env.getBoundingClientRect(), b = s.spot('box'), x = b.x - a.left - a.width / 2, y = b.y - a.top - a.height / 2, up = Math.min(0, y) - 130, n = 20;
  await env.animate(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return { transform: `translate(${x * t}px, ${2 * u * t * up + t * t * y}px) rotate(${t * -200}deg) scale(${1 - 0.88 * t})`, opacity: t > 0.96 ? 0 : 1 }; }), { duration: 720, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'forwards' }).finished; env.hidden = true; sound.play.pick();
}
/** Out of the box and into the letterbox at the house. */
async function deliver(s: Street) {
  env.hidden = false; const p = (at: { x: number; y: number }) => [at.x - innerWidth / 2, at.y - env.offsetTop - env.offsetHeight / 2], [x0, y0] = p(s.spot('box')), [x1, y1] = p(s.spot('letter')), n = 18;
  await env.animate(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return { transform: `translate(${x0 + (x1 - x0) * t}px, ${y0 + (y1 - y0) * t - 340 * t * (1 - t)}px) rotate(${t * 360}deg) scale(${0.1 + 0.62 * t * (1 - t)})` }; }), { duration: 780, fill: 'forwards' }).finished; env.hidden = true;
}
/** Keep a phone number on one line. */
const unbroken = (t: string) => (t.includes('@') ? t : t.replace(/ /g, '\u00a0').replace(/-/g, '\u2011'));
function finish(ok: boolean, to: string) {
  way.hidden = true; const [h, p, r] = [$('h2', done), $('p', done), $('.row', done)], btn = (t: string, cls: string, go: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.className = `btn ${cls}`; b.textContent = t; b.onclick = go; return b; };
  h.textContent = ok ? 'Got it. Thank you!' : 'It didn’t send.'; p.textContent = ok ? `Your quote is in my inbox. I’ll reply to ${unbroken(to)} within a day.` : 'Your quote hasn’t reached me. Send the same quote on WhatsApp, or try again.'; $('ol', done).hidden = !ok;
  if (ok) r.replaceChildren(btn('See my work', 'ink', () => { box.close(); $<HTMLElement>('[data-walk]').click(); }), btn('Back to the street', 'line', () => box.close()));
  else { const a = document.createElement('a'); a.className = 'btn ink'; a.textContent = 'Send on WhatsApp'; a.href = waLink(letter()); a.target = '_blank'; a.rel = 'noopener'; r.replaceChildren(a, btn('Try again', 'line', () => { trip.hidden = true; form.hidden = false; show(names.length - 1); })); }
  done.hidden = false; play(done, [{ transform: 'translateY(50px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: SPRING }); h.focus({ preventScroll: true });
}
