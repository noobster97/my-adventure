// Smoke test for the built site. Usage: npm run build && npm test
// Serves dist/ under /my-adventure/ (like GitHub Pages), then checks every route in Chromium.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); // uses the Playwright already installed on this machine
const axeSource = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');

const BASE = '/my-adventure/';
const DIST = resolve('dist');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.png': 'image/png', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!u.startsWith(BASE)) { res.writeHead(404); return res.end('outside base'); }
  let f = join(DIST, u.slice(BASE.length));
  try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); const b = await readFile(f); res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); res.end(b); }
  catch { res.writeHead(404, { 'content-type': 'text/html' }); res.end(await readFile(join(DIST, '404.html'))); }
}).listen(4399);
const origin = 'http://127.0.0.1:4399';

const sitemap = await readFile(join(DIST, 'sitemap-0.xml'), 'utf8');
const routes = [...sitemap.matchAll(/<loc>https:\/\/noobster97\.github\.io(\/my-adventure\/[^<]*)<\/loc>/g)].map((m) => m[1]);
const browser = await chromium.launch();
let failures = 0;
const fail = (r, msg) => { failures++; console.log(`  ✗ ${r}: ${msg}`); };

for (const [label, viewport, js] of [['desktop', { width: 1440, height: 900 }, true], ['phone', { width: 390, height: 844 }, true], ['no-js', { width: 1280, height: 800 }, false]]) {
  console.log(`\n${label}`);
  const ctx = await browser.newContext({ viewport, javaScriptEnabled: js });
  for (const r of routes) {
    const page = await ctx.newPage();
    const errors = [], bad = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (res) => res.status() >= 400 && bad.push(`${res.status()} ${res.url()}`));
    const res = await page.goto(origin + r, { waitUntil: 'load' });
    if (res.status() !== 200) fail(r, `status ${res.status()}`);
    if (errors.length) fail(r, `console: ${errors.join(' | ')}`);
    if (bad.length) fail(r, `requests: ${bad.join(', ')}`);
    const h1 = await page.locator('h1').count(); if (h1 !== 1) fail(r, `${h1} h1 elements`);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 1) fail(r, `horizontal overflow ${over}px`);
    const noAlt = await page.locator('img:not([alt])').count(); if (noAlt) fail(r, `${noAlt} images without alt`);
    if (label === 'desktop') {
      await page.addScriptTag({ content: axeSource });
      const v = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.map((x) => `${x.id} (${x.nodes.map((n) => n.target.join(' ')).join('; ')})`));
      if (v.length) fail(r, `axe: ${v.join(', ')}`);
    }
    await page.close();
  }
  await ctx.close();
  console.log(`  checked ${routes.length} routes`);
}
// Old hash links from the previous site must land on the new pages.
const p = await browser.newPage();
for (const [hash, to] of [['#/work', 'work/'], ['#/rates', 'services/'], ['#experience', 'path/']]) {
  await p.goto('about:blank'); await p.goto(origin + BASE + hash); await p.waitForURL('**/' + to, { timeout: 3000 }).catch(() => fail(hash, `did not redirect to ${to}`));
}
await browser.close(); server.close();
console.log(failures ? `\n${failures} problem(s)` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
