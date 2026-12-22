// The hall demo. Nothing downloads until someone presses a session (or runs a query); then PGlite, a full Postgres,
// starts in this tab. Every line in the log is a statement that really ran and what the database really said.
import type { PGlite } from '@electric-sql/pglite';
import { $ } from './env';
const log = $('#log'), verdict = $('#verdict'), table = $<HTMLTableElement>('#ledger'), sql = $<HTMLFormElement>('#sql'), box = $<HTMLInputElement>('#sql-in');
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// The next three weekends.
const days: Date[] = []; for (const d = new Date(new Date().setHours(12, 0, 0, 0)); days.length < 6; d.setDate(d.getDate() + 1)) if (d.getTime() > Date.now() + 864e5 && (d.getDay() === 6 || (d.getDay() === 0 && days.length))) days.push(new Date(d));
const SESS = [['siang', 'Day'], ['malam', 'Night']] as const;
type Row = { couple: string; day: string; session: string };
const seed: Row[] = [{ couple: 'Mei Ling & Jason', day: iso(days[0]), session: 'siang' }, { couple: 'Farah & Imran', day: iso(days[2]), session: 'malam' }, { couple: 'Divya & Arun', day: iso(days[5]), session: 'siang' }];
const PAIRS = [['Aisyah & Danial', 'Nurul & Hafiz'], ['Siti & Amir', 'Priya & Kumar'], ['Hana & Zaki', 'Li Wei & Sam'], ['Balqis & Irfan', 'Mira & Luqman']]; let turn = 0;
let rows = seed, busy = false;

function draw(fresh?: string) {
  table.tHead!.innerHTML = ''; const h = table.tHead!.insertRow(); h.append(document.createElement('td'));
  for (const d of days) { const th = document.createElement('th'); th.scope = 'col'; const b = document.createElement('b'); b.textContent = String(d.getDate()); th.append(d.toLocaleDateString('en-GB', { weekday: 'short' }), b, d.toLocaleDateString('en-GB', { month: 'short' })); h.append(th); }
  const body = table.tBodies[0]; body.innerHTML = '';
  for (const [id, label] of SESS) {
    const tr = body.insertRow(), th = document.createElement('th'); th.scope = 'row'; th.textContent = label; tr.append(th);
    for (const d of days) {
      const day = iso(d), got = rows.find((r) => r.day === day && r.session === id), b = document.createElement('button'), when = `${d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}, ${label.toLowerCase()}`;
      b.type = 'button'; b.className = got ? 'taken' : 'free'; if (fresh === day + id) b.classList.add('fresh'); b.textContent = got ? got.couple : 'Free'; b.setAttribute('aria-label', got ? `${when}: taken by ${got.couple}. Try anyway` : `${when}: free. Book it twice at once`);
      b.addEventListener('click', () => race(day, id, !!got)); tr.insertCell().append(b);
    }
  }
}
function line(text: string, cls = '') { const p = document.createElement('p'); p.className = cls; p.textContent = text; log.append(p); log.scrollTop = log.scrollHeight; return p; }

let db: Promise<PGlite> | null = null;
const NO_DB = 'The database could not start in this browser. The rule that matters is the one line of SQL shown here.';
function start() {
  return (db ??= (async () => {
    const t = performance.now(), wait = line('-- downloading and starting Postgres…', 'c'); verdict.textContent = 'Starting Postgres in your browser. The first time takes a few seconds.';
    const { PGlite } = await import('@electric-sql/pglite'); const pg = await PGlite.create();
    await pg.exec(`create table bookings (couple text not null, day date not null, session text check (session in ('siang', 'malam')), constraint one_couple_per_session unique (day, session));`);
    for (const r of seed) await pg.query('insert into bookings values ($1, $2, $3)', [r.couple, r.day, r.session]);
    const v = await pg.query<{ v: string }>("select split_part(version(), ' ', 2) as v"); wait.textContent = `-- Postgres ${v.rows[0].v} running in this tab, ready in ${((performance.now() - t) / 1000).toFixed(1)} s`; return pg;
  })().catch((e) => { db = null; throw e; }));
}
async function refresh(fresh?: string) { const pg = await start(); rows = (await pg.query<Row>("select couple, to_char(day, 'YYYY-MM-DD') as day, session from bookings")).rows; draw(fresh); }
async function race(day: string, session: string, taken: boolean) {
  if (busy) return; busy = true; table.classList.add('busy');
  try {
    const pg = await start(), pair = PAIRS[turn++ % PAIRS.length], who = taken ? [pair[0]] : Math.random() < 0.5 ? pair : [...pair].reverse(); line('');
    // Both requests are sent before either has an answer.
    const results = await Promise.all(who.map(async (couple) => {
      const t = performance.now(); line(`insert into bookings values ('${couple}', '${day}', '${session}');`);
      try { await pg.query('insert into bookings values ($1, $2, $3)', [couple, day, session]); return { couple, ok: true, ms: performance.now() - t, msg: 'INSERT 0 1' }; }
      catch (e: any) { return { couple, ok: false, ms: performance.now() - t, msg: `ERROR ${e.code}: ${e.message}` }; }
    }));
    for (const r of results) line(`${r.couple}: ${r.msg} (${r.ms.toFixed(1)} ms)`, r.ok ? 'ok' : 'no');
    const won = results.find((r) => r.ok), lost = results.find((r) => !r.ok); await refresh(won && day + session);
    verdict.textContent = won ? `${won.couple} got it. ${lost!.couple} were told it’s taken.` : `Still taken. ${lost!.couple} were turned away by the database itself.`;
  } catch (e) { console.error(e); line('-- could not start the database here', 'no'); verdict.textContent = NO_DB; }
  finally { busy = false; table.classList.remove('busy'); }
}
sql.addEventListener('submit', async (e) => {
  e.preventDefault(); const q = box.value.trim(); if (!q || busy) return; busy = true;
  try {
    const pg = await start(); line(''); line(q);
    try { const t = performance.now(), out = (await pg.exec(q)).at(-1), ms = (performance.now() - t).toFixed(1);
      if (out?.fields.length) { out.rows.slice(0, 12).forEach((r: any) => line(out.fields.map((f) => (r[f.name] instanceof Date ? r[f.name].toISOString().slice(0, 10) : String(r[f.name]))).join('  |  '), 'r')); line(`${out.rows.length} rows (${ms} ms)`, 'ok'); }
      else line(`${out?.affectedRows ?? 0} rows changed (${ms} ms)`, 'ok');
    } catch (err: any) { line(`ERROR ${err.code ?? ''}: ${err.message}`, 'no'); }
    verdict.textContent = 'That ran on the real database in this tab. The calendar shows what is in the table now.';
    try { await refresh(); } catch { line('-- you dropped the table. Fair. Starting again.', 'c'); db = null; rows = seed; draw(); }
  } catch { line('-- could not start the database here', 'no'); verdict.textContent = NO_DB; } finally { busy = false; }
});
draw();
