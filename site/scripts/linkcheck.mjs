// Crawls the built site under /my-adventure/ (as GitHub Pages serves it) and reports broken internal links and assets.
import { readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
const DIST = resolve('dist'), BASE = '/my-adventure/';
const exists = async (p) => { try { const st = await stat(p); return st.isDirectory() ? (await stat(join(p, 'index.html')).then(() => true, () => false)) : true; } catch { return false; } };
const seen = new Set(), queue = [BASE], bad = [];
while (queue.length) {
  const page = queue.shift(); if (seen.has(page)) continue; seen.add(page);
  const file = join(DIST, page.slice(BASE.length), page.endsWith('/') ? 'index.html' : '');
  let html; try { html = await readFile(file, 'utf8'); } catch { bad.push(`${page} (page missing)`); continue; }
  const refs = [...html.matchAll(/(?:href|src|data-screen)="([^"#]+)/g), ...html.matchAll(/srcset="([^"]+)"/g)].flatMap((m) => m[0].startsWith('srcset') ? m[1].split(',').map((x) => x.trim().split(/\s+/)[0]) : [m[1]]);
  for (const r of refs) {
    if (/^(https?:|mailto:|tel:|data:)/.test(r)) continue;
    const abs = new URL(r, 'https://x' + page).pathname;
    if (!abs.startsWith(BASE)) { bad.push(`${page} → ${r} (outside ${BASE})`); continue; }
    if (!(await exists(join(DIST, decodeURIComponent(abs.slice(BASE.length)))))) bad.push(`${page} → ${r}`);
    else if (abs.endsWith('/') && !seen.has(abs)) queue.push(abs);
  }
}
console.log(`${seen.size} pages crawled`); if (bad.length) { console.log(bad.join('\n')); process.exit(1); } else console.log('No broken internal links or assets');
