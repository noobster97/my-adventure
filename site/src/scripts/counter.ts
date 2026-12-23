// The small system on the visitor's counter. Everything lives in this page: an order placed on the phone becomes a
// ticket on the counter screen, and whatever the owner presses there is told to the phone.
import { $, $$, RM } from './env';
import { TRADES, LOOK, type Kind, type Trade } from '../data/trades';
import { roll, flow, toss, play, calm, SPRING } from './motion';
import * as sound from './sound';

interface Ticket { no: string; who: string; lines: [number, number][]; at?: string; step: number; mine: boolean; li: HTMLLIElement }
interface Hooks { opened(): void; closed(): void; greet(glad?: boolean): void }
const box = $<HTMLDialogElement>('#counter'), say = $('#counter-say'), phone = $('#phone'), till = $('#till'), screen = $('.screen', phone), rail = $('.rail', till), push = $('.push', phone), tabs = $$('.tabs button', box), badge = $('.tabs b', box);
const root = document.documentElement;
let T: Trade, kind: Kind, name = '', tickets: Ticket[] = [], cart = new Map<number, number>(), at = '', mine: Ticket | null = null, no = 0, count = 0, sum = 0, side = 'phone', hooks: Hooks, opener: HTMLElement | null = null, bye = 0, taught = 0;
export const inside = () => box.open;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
const button = (text: string, cls: string, press: () => void) => { const b = el('button', text, cls); b.type = 'button'; b.onclick = press; return b; };
const cash = (n: number) => 'RM ' + n.toFixed(2), cost = (l: [number, number][]) => l.reduce((a, [i, n]) => a + (T.items[i][1] ?? 0) * n, 0), priced = () => T.items.some((x) => x[1] !== undefined);
const single = () => getComputedStyle($('.tabs', box)).display !== 'none', waiting = () => tickets.filter((t) => t.step < T.steps.length);
function tell(text: string) { if (say.textContent === text) return; say.textContent = text; play(say, [{ transform: 'scale(0.86)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: SPRING }); }

// ---------------------------------------------------------------- the customer's phone
function menu() {
  mine = null; cart = new Map(); at = ''; const list = el('ul', '', 'items'), times = T.times && el('div', '', 'times'), send = button('', 'btn send', order);
  const paint = () => {
    list.replaceChildren(...T.items.map(([label, price], i) => {
      const li = el('li'), n = cart.get(i) ?? 0, words = el('span', label), p = el('small', price === undefined ? '' : cash(price));
      if (!T.many) { const b = button('', 'pick', () => { cart = new Map([[i, 1]]); paint(); }); b.setAttribute('aria-pressed', String(!!n)); b.append(words, p); li.append(b); return li; }
      words.append(p); const add = button(n ? '+' : 'Add', n ? 'step' : 'step wide', () => { cart.set(i, n + 1); paint(); }); add.ariaLabel = `Add ${label}`; add.dataset.k = `${i}+`; li.append(words);
      if (n) { const less = button('−', 'step', () => { n > 1 ? cart.set(i, n - 1) : cart.delete(i); paint(); }); less.ariaLabel = `Remove one ${label}`; less.dataset.k = `${i}-`; li.append(less, el('b', String(n), 'n')); } li.append(add); return li;
    }));
    const taken = new Set(tickets.filter((t) => t.at).map((t) => t.at)); times?.replaceChildren(...T.times!.map((t) => { const b = button(t, 'time', () => { at = t; paint(); }); b.disabled = taken.has(t); if (b.disabled) b.ariaLabel = `${t}, taken`; b.setAttribute('aria-pressed', String(at === t)); return b; }));
    const total = cost([...cart]); send.textContent = T.send + (total ? ` · ${cash(total)}` : ''); send.classList.toggle('dim', !cart.size || (!!T.times && !at));
  };
  // Painting replaces the buttons, so give the keyboard its place back.
  list.addEventListener('click', (e) => { const k = (e.target as Element).closest<HTMLElement>('button'), row = k?.closest('li'); if (!k || !row) return; const r = [...list.children].indexOf(row), key = k.dataset.k; queueMicrotask(() => { const now = list.children[r]; (key && now.querySelector<HTMLElement>(`[data-k="${key}"]`) || [...now.querySelectorAll<HTMLElement>('button')].pop())?.focus({ preventScroll: true }); }); }, true);
  times?.addEventListener('click', () => queueMicrotask(() => $('[aria-pressed=true]', times)?.focus({ preventScroll: true })), true);
  screen.replaceChildren(el('h3', T.ask), list, ...(times ? [el('p', 'Free times today', 'lbl'), times] : []), send); paint();
}
function order() {
  if (!cart.size) return tell('Pick something first.'); if (T.times && !at) return tell('Now choose a free time.');
  const t = (mine = ticket('You', [...cart].sort((a, b) => a[0] - b[0]), at || undefined, true)), start = $('.send', screen).getBoundingClientRect(); sound.play.pick();
  const slip = t.li.cloneNode(true) as HTMLElement, small = single(); $('.do', slip).remove(); track(); t.li.style.visibility = 'hidden';
  flow(() => [...rail.children] as HTMLElement[], () => { tickets.push(t); rail.append(t.li); }); rail.scrollTop = rail.scrollHeight; tally();
  const land = small ? tabs[1] : t.li;
  toss(slip, start, land.getBoundingClientRect(), box, small ? 0.24 : 1).then(() => {
    t.li.style.visibility = ''; if (!box.open) return; sound.play.beep(1); if (small) { play(tabs[1], [{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 300 }); setTimeout(() => box.open && mine === t && show('till'), calm() ? 0 : 420); }
    play(t.li, [{ transform: 'translateY(-10px) rotate(-3deg)' }, { transform: 'rotate(2deg)', offset: 0.45 }, { transform: 'rotate(-1deg)', offset: 0.75 }, { transform: 'none' }], { duration: 620 });
    if (!taught) { taught = 1; tell(`That went straight to your counter. Now you’re the boss. ${T.say.press}`); }
  });
}
function track() {
  const t = mine!, all = [T.sent, ...T.steps.map((s) => s[1])], over = t.step >= T.steps.length, ol = el('ol', '', 'track'); all.forEach((s, i) => { const li = el('li', s); if (i < t.step || over) li.className = 'was'; else if (i === t.step) { li.className = 'now'; li.setAttribute('aria-current', 'step'); } ol.append(li); });
  const ahead = tickets.filter((x) => !x.mine && x.step === 0 && x.no < t.no).length, lines = t.lines.map(([i, n]) => (n > 1 ? `${n} × ` : '') + T.items[i][0]).join(', ');
  const body: Node[] = [el('p', t.at ? 'Your booking' : 'Your number', 'lbl'), el('p', t.at ?? t.no, 'big'), el('p', lines, 'what'), ol]; if (!T.times && t.step === 0) body.splice(3, 0, el('p', ahead ? `${ahead} before you` : 'You are next', 'ahead'));
  if (over) body.push(button('Start again', 'btn send', () => { menu(); tell(T.say.pick); })); screen.replaceChildren(...body); const now = $('.now, .was:last-child', ol); if (t.step) play(now, [{ transform: 'translateX(-14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420 });
}
function notify(text: string) { clearTimeout(bye); $('span', push).textContent = text; push.hidden = false; play(push, [{ transform: 'translateY(-130%)' }, { transform: 'none' }], { duration: 460, easing: SPRING }); if (!calm()) play(phone, [0, -5, 5, -4, 3, 0].map((x) => ({ translate: `${x}px 0` })), { duration: 320, easing: 'linear' }); bye = window.setTimeout(() => (push.hidden = true), 3600); }

// ---------------------------------------------------------------- the owner's counter
function ticket(who: string, lines: [number, number][], when: string | undefined, own: boolean): Ticket {
  const t: Ticket = { no: T.mark + String(no++).padStart(3, '0'), who, lines, at: when, step: 0, mine: own, li: el('li', '', own ? 'tix mine' : 'tix') }; fill(t); return t;
}
function fill(t: Ticket) {
  const over = t.step >= T.steps.length, head = el('p', '', 'id'), ul = el('ul'); head.append(el('b', t.at ?? t.no), el('span', t.mine ? 'From the phone' : t.who)); for (const [i, n] of t.lines) ul.append(el('li', (n > 1 ? `${n} × ` : '') + T.items[i][0]));
  const state = el('p', t.step ? T.steps[t.step - 1][1] : t.mine ? 'New' : 'Waiting', 'state'); t.li.replaceChildren(head, ul, ...(over ? [] : [state]));
  if (!over) { const b = button(T.steps[t.step][0], 'btn do', () => advance(t)); b.setAttribute('aria-label', `${T.steps[t.step][0]}, ${t.at ?? t.no}`); t.li.append(b); }
}
function advance(t: Ticket) {
  t.step++; const over = t.step >= T.steps.length, held = t.li.contains(document.activeElement); fill(t); sound.play[over ? 'drop' : 'pick'](); if (!over) play($('.state', t.li), [{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 300 });
  if (t.mine) { track(); notify(T.steps[t.step - 1][1]); if (single()) tabs[0].classList.add('news'); } else if (mine) track();
  if (held && !over) $<HTMLButtonElement>('.do', t.li).focus({ preventScroll: true });
  if (over) {
    count++; sum += cost(t.lines); const mark = el('span', 'Done', 'stamp'); t.li.append(mark); play(mark, [{ transform: 'rotate(-9deg) scale(2.6)', opacity: 0 }, { transform: 'rotate(-9deg) scale(1)', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' });
    setTimeout(() => { const gone = () => { flow(() => [...rail.children] as HTMLElement[], () => { t.li.remove(); tickets = tickets.filter((x) => x !== t); }); tally(); if (held && box.open) ($('.do', rail) ?? $('#counter-want')).focus({ preventScroll: true }); }; const a = play(t.li, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-60px) rotate(5deg)', opacity: 0 }], { duration: 300, fill: 'forwards', easing: 'ease-in' }); a ? a.finished.then(gone, gone) : gone(); }, calm() ? 0 : 800);
    tally();
  }
  if (!t.mine) return;
  if (over) { taught = 3; hooks.greet(true); tell(`That’s the whole job done. Want the real one for ${name}?`); $('.deal', box).classList.add('ripe'); }
  else if (taught < 2) { taught = 2; tell(single() ? 'Your customer was told straight away. Look at the phone, then finish the job here.' : 'See the phone? Your customer was told straight away. Now finish the job.'); }
}
function tally() { const n = waiting().length; badge.hidden = !n; badge.textContent = String(n); roll($('#till-count'), String(count)); roll($('#till-sum'), RM(Math.round(sum))); $('.none', till).hidden = !!tickets.length; }
function show(to: string) {
  if (side === to) return; side = to; box.dataset.side = to; tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.side === to))); if (to === 'phone') tabs[0].classList.remove('news'); else rail.scrollTop = rail.scrollHeight; if (single()) play(to === 'phone' ? phone : till, [{ transform: `translateX(${to === 'phone' ? -70 : 70}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340 });
}
tabs.forEach((b) => b.addEventListener('click', () => show(b.dataset.side!)));

// ---------------------------------------------------------------- the door
export function enterShop(shop: string, k: Kind, h: Hooks) {
  if (box.open || !shop) return; name = shop; kind = k; T = TRADES[kind]; hooks = h; taught = 0; [count, sum] = T.before; no = T.first; tickets = []; const L = LOOK[kind];
  for (const [p, v] of Object.entries({ '--wall': L.wall, '--accent': L.deep, '--on': L.ink })) box.style.setProperty(p, v); box.setAttribute('aria-label', `Inside ${name}`); $$('[data-shop]', box).forEach((e) => (e.textContent = name)); $('.deal', box).classList.remove('ripe'); tabs[0].classList.remove('news'); push.hidden = true;
  for (const [who, items, when] of T.waiting) tickets.push(ticket(who, [...new Set(items)].map((i) => [i, items.filter((x) => x === i).length]), when, false)); rail.replaceChildren(...tickets.map((t) => t.li));
  $('#till-title').textContent = T.board; $('.none', till).textContent = T.none; $('#till-money').hidden = !priced(); for (const id of ['#till-count', '#till-sum']) { $(id).textContent = ''; delete $(id).dataset.now; } tally(); side = ''; show('phone'); menu();
  $('#counter-want').dataset.wa = `Hi Syafiq, I tried the shop system on your site. I want something like it for ${name} (${{ shop: 'shop', cafe: 'café', clinic: 'clinic', salon: 'salon', workshop: 'workshop', office: 'office' }[kind]}).`;
  opener = document.activeElement as HTMLElement; root.classList.add('inside'); say.textContent = ''; box.showModal(); $('#counter-out').focus({ preventScroll: true }); tell(`Welcome to ${name}. Be a customer first. ${T.say.pick}`); h.opened();
}
box.addEventListener('close', () => { clearTimeout(bye); root.classList.remove('inside'); hooks?.closed(); const o = opener; opener = null; setTimeout(() => { if (!box.open && document.activeElement === document.body) o?.focus({ preventScroll: true }); }, 360); /* the page is still fading back in */ });
$('#counter-out').addEventListener('click', () => box.close());
$('#counter-price').addEventListener('click', (e) => { const b = $<HTMLInputElement>(`#order input[value="${(e.currentTarget as HTMLElement).dataset.pick}"]`); if (!b.checked) { b.checked = true; b.dispatchEvent(new Event('change', { bubbles: true })); } opener = null; box.close(); $('#prices').scrollIntoView({ behavior: 'instant' }); });
/** Where the shopkeeper should stand: the gap the page leaves between the bubble and the screens. */
export function gap() { const s = say.getBoundingClientRect(), p = phone.getBoundingClientRect(), t = till.getBoundingClientRect(), one = single(), W = innerWidth, H = innerHeight, low = one ? $('.tabs', box).getBoundingClientRect().top : H * 0.62; return { x: one ? (s.left + s.right) / 2 / W : (p.right + t.left) / 2 / W, top: (s.bottom + 14) / H, bottom: Math.max(low / H, (s.bottom + 70) / H) }; }
