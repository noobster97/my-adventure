// What the visitor has ordered. The tick boxes on the menu are the only record of it: the bill, the quote and the shop
// on the street all read from here, so they cannot disagree.
import { $, $$, RM } from './env';

const form = $<HTMLFormElement>('#order'), boxes = $$<HTMLInputElement>('input', form), qty: Record<string, number> = {};
const box = (id: string) => boxes.find((b) => b.value === id)!;
export interface Line { id: string; name: string; time: string; n: number; min: number; many: boolean; monthly: boolean; from: boolean; sum: number }
export interface Order { lines: Line[]; once: number; month: number; from: boolean }
export function order(): Order {
  const lines = boxes.filter((b) => b.checked).map((b): Line => { const suf = b.dataset.suffix || '', many = /page|hour/.test(suf), min = /hour/.test(suf) ? 2 : 1, n = many ? (qty[b.value] ??= min) : 1; return { id: b.value, name: b.dataset.name!, time: b.dataset.time || '', n, min, many, monthly: /month/.test(suf), from: !!b.dataset.from, sum: Number(b.dataset.price) * n }; });
  const add = (m: boolean) => lines.filter((l) => l.monthly === m).reduce((a, l) => a + l.sum, 0);
  return { lines, once: add(false), month: add(true), from: lines.some((l) => l.from) };
}
const heard: (() => void)[] = [], tell = () => heard.forEach((f) => f());
export const onOrder = (f: () => void) => { heard.push(f); f(); };
export const has = (id: string) => box(id).checked;
/** Tick or untick something. Only one package per group: ticking another swaps it. */
export function pick(id: string, on: boolean) { const b = box(id); b.checked = on; if (on && b.dataset.one) boxes.forEach((x) => { if (x !== b && x.name === b.name) x.checked = false; }); tell(); }
export function count(id: string, n: number) { qty[id] = n; tell(); }
form.addEventListener('change', (e) => { const b = e.target as HTMLInputElement; pick(b.value, b.checked); }); form.addEventListener('submit', (e) => e.preventDefault());

export const total = (o: Order) => (o.from ? 'from ' : '') + RM(o.once);
/** Fewer / more buttons for things sold by the page or the hour. */
export function stepper(l: Line) {
  const s = document.createElement('span'); s.className = 'qty';
  for (const d of [-1, 1]) { const k = document.createElement('button'); k.type = 'button'; k.textContent = d < 0 ? '−' : '+'; k.ariaLabel = `${d < 0 ? 'Fewer' : 'More'}: ${l.name}`; k.disabled = d < 0 && l.n <= l.min; k.onclick = (e) => { e.preventDefault(); const list = k.closest('#lines, .opts')!; count(l.id, Math.max(l.min, l.n + d)); list.querySelector<HTMLElement>(`[aria-label="${k.ariaLabel}"]`)?.focus({ preventScroll: true }); }; s.append(k); if (d < 0) s.append(String(l.n)); }
  return s;
}
/** The order as text, for WhatsApp and for the message that reaches the inbox. */
export const asText = (o: Order) => [...o.lines.map((l) => `• ${l.name}${l.n > 1 ? ` x ${l.n}` : ''}: ${l.from ? 'from ' : ''}${RM(l.sum)}${l.monthly ? '/month' : ''}`), `Total: ${total(o)}`, o.month ? `Monthly: ${RM(o.month)}` : ''].filter(Boolean).join('\n');
