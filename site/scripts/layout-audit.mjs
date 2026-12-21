// Layout audit. Usage: npm run build && npm run check:layout
// Steps through every resting point of the one-page film, then down the ordinary sections after it (every half
// screen), at several screen sizes, and reports text that runs off the screen, sits under the header (at the top of
// each section), is cut off, or overlaps other text, and any sideways scrolling.
// SIZES=1440x900,390x844 limits the sizes; SHOTS=1 saves a screenshot of each point to the current folder.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import { createServer } from 'node:http'; import { readFile, stat } from 'node:fs/promises'; import { extname, join, resolve } from 'node:path';
const DIST = resolve('dist');
const server = createServer(async (req, res) => { const u = decodeURIComponent(new URL(req.url, 'http://x').pathname); let f = join(DIST, u.slice(13)); try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); res.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }[extname(f)] || 'application/octet-stream' }); res.end(await readFile(f)); } catch { res.writeHead(404); res.end(); } }).listen(4415);
const sizes = (process.env.SIZES || '1440x900,1280x720,1024x768,768x1024,390x844,360x640').split(',').map((s) => s.split('x').map(Number));
const shots = !!process.env.SHOTS;
const b = await chromium.launch();
let problems = 0;
for (const [W, H] of sizes) {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.goto('http://127.0.0.1:4415/my-adventure/?scene=off'); await p.addStyleTag({ content: '*{pointer-events:auto!important}' }); await p.waitForTimeout(600);
  const pts = await p.evaluate(() => {
    const f = window.__film, out = [['top', 0]];
    const len = (id) => f.scenes.find((s) => s.id === id).len;
    for (let k = 0; k < len('build') - 2; k++) out.push(['build', k + 1.5]);
    out.push(['build', 0.5], ['build', len('build') - 0.7]);
    const per = Number(document.getElementById('work').dataset.per || 1);
    for (let k = 0; k < len('work') / per; k++) out.push(['work', k * per + 0.05], ['work', k * per + 0.35 * per]);
    for (const el of f.flows) {
      out.push([el.id, 'top']);
      for (let k = 0.5; k < el.offsetHeight / innerHeight; k += 0.5) out.push([el.id, k]);
    }
    return out;
  });
  for (const [id, k] of pts) {
    await p.evaluate(([id, k]) => {
      const fl = window.__film.flows.find((e) => e.id === id);
      scrollTo(0, fl ? fl.getBoundingClientRect().top + scrollY + (k === 'top' ? 0 : k * innerHeight) : window.__film.at(id, k));
    }, [id, k]);
    await p.waitForTimeout(450);
    const r = await p.evaluate(([id, k]) => {
      const W = innerWidth, H = innerHeight, hh = 64, issues = [];
      const header = [...document.querySelectorAll('.site-header a, .site-header button')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect());
      // An ordinary section scrolls like any page: text meets the screen's edges and passes under the header there.
      const flow = window.__film.flows.some((e) => e.id === id);
      const cur = flow ? document.getElementById(id) : document.querySelector('main.film > .scene.cur'); if (!cur) return ['no current scene'];
      const vis = (el) => { let e = el; while (e && e !== document.body) { const cs = getComputedStyle(e); if (cs.opacity === '0' || cs.visibility === 'hidden' || cs.display === 'none') return false; e = e.parentElement; } return true; };
      // Is the element actually shown, i.e. not wiped away by a clip-path on it or an ancestor?
      const clipped = (el) => { const r = el.getBoundingClientRect(); for (const fx of [0.1, 0.5, 0.9]) for (const fy of [0.3, 0.7]) { const x = r.left + r.width * fx, y = r.top + r.height * fy; if (x < 0 || y < 0 || x >= W || y >= H) continue; if (document.elementsFromPoint(x, y).some((h) => h === el || el.contains(h))) return false; } return true; };
      const leaves = [...cur.querySelectorAll('h1,h2,h3,h4,p,li,a,button,label,span.chip,legend,b')].filter((e) => {
        if (!vis(e) || !e.textContent.trim()) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
        if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) return false;
        return !clipped(e);
      });
      const name = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''} "${e.textContent.trim().slice(0, 28)}"`;
      for (const e of leaves) {
        const r = e.getBoundingClientRect();
        if (r.left < -1 || r.right > W + 1) issues.push(`off the side: ${name(e)} (${Math.round(r.left)}..${Math.round(r.right)})`);
        const scrolls = Number(cur.dataset.over) > 0, pan = document.documentElement.hasAttribute('data-pan');
        if (!flow && !scrolls && r.bottom > H + 1 && r.top < H) issues.push(`cut at bottom: ${name(e)} (bottom ${Math.round(r.bottom)})`);
        if (!pan && (!flow || k === 'top') && r.top < hh - 2 && r.bottom > 0 && header.some((h) => h.left < r.right && h.right > r.left && h.bottom > r.top)) issues.push(`under the header: ${name(e)} (top ${Math.round(r.top)})`);
        if (!e.matches('a.shot') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible') issues.push(`text cut inside: ${name(e)}`);
      }
      // Text on text: leaf boxes that overlap without one containing the other.
      const ts = leaves.filter((e) => !e.querySelector('h1,h2,h3,h4,p,li,a,button,label') && !e.closest('[data-stack] .pl'));
      for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
        const a = ts[i], c = ts[j]; if (a.contains(c) || c.contains(a)) continue;
        const A = a.getBoundingClientRect(), C = c.getBoundingClientRect();
        const ox = Math.min(A.right, C.right) - Math.max(A.left, C.left), oy = Math.min(A.bottom, C.bottom) - Math.max(A.top, C.top);
        if (ox > 3 && oy > 3) issues.push(`overlap: ${name(a)} × ${name(c)}`);
      }
      if (document.documentElement.scrollWidth > W + 1) issues.push(`page scrolls sideways (${document.documentElement.scrollWidth})`);
      return [...new Set(issues)];
    }, [id, k]);
    if (r.length) { problems += r.length; console.log(`${W}x${H} ${id}:${k}\n  ` + r.join('\n  ')); }
    if (shots) await p.screenshot({ path: `layout-${W}x${H}-${id}-${k}.png` });
  }
  await p.close();
}
console.log(problems ? `${problems} problem(s)` : 'No layout problems');
process.exitCode = problems ? 1 : 0;
await b.close(); server.close();
