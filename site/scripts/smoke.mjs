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
  // The accessibility scan checks settled pages, so reveal animations are switched off for the desktop pass.
  const ctx = await browser.newContext({ viewport, javaScriptEnabled: js, reducedMotion: label === 'desktop' ? 'reduce' : 'no-preference' });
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
// The instant estimate adds up from the rate card.
{ const p = await browser.newPage(); await p.goto(origin + BASE + 'services/');
  await p.check('input[value="web-business"]'); await p.check('input[value="care-pro"]'); await p.check('input[value="addon-page"]'); await p.fill('[data-qty-for="addon-page"]', '2');
  const [once, month] = [await p.textContent('#est-once'), await p.textContent('#est-month')];
  if (once !== 'RM 2,100' || month !== 'RM 450') fail('estimate', `got ${once} / ${month}, expected RM 2,100 / RM 450`);
  const href = decodeURIComponent((await p.getAttribute('#est-send', 'href')) || '');
  if (!href.includes('Business Website') || !href.includes('Today: RM 2,100')) fail('estimate', 'WhatsApp message missing the estimate');
  await p.close(); }
// Old hash links from the previous site must land on the new pages.
const p = await browser.newPage();
for (const [hash, to] of [['#/work', 'work/'], ['#/rates', 'services/'], ['#experience', 'path/']]) {
  await p.goto('about:blank'); await p.goto(origin + BASE + hash); await p.waitForURL('**/' + to, { timeout: 3000 }).catch(() => fail(hash, `did not redirect to ${to}`));
}

// The live instrument: needs software WebGL here, so it runs in its own browser.
console.log('\nscene');
const gl = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const sceneState = async (query, opts = {}) => {
  const ctx = await gl.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  const pg = await ctx.newPage(); const errors = [];
  pg.on('console', (m) => m.type() === 'error' && errors.push(m.text())); pg.on('pageerror', (e) => errors.push(e.message));
  await pg.goto(origin + BASE + query);
  await pg.waitForFunction(() => ['live', 'failed', 'lost'].includes(document.querySelector('figure.instrument')?.dataset.scene), null, { timeout: 45000 }).catch(() => {});
  await pg.waitForTimeout(500);
  const state = await pg.evaluate(() => ({ scene: document.querySelector('figure.instrument')?.dataset.scene, img: getComputedStyle(document.querySelector('figure.instrument img')).opacity, btn: !document.querySelector('.idea-btn')?.hidden }));
  return { pg, ctx, state, errors };
};
{ const r = await sceneState('?scene=full');
  if (r.state.scene !== 'live') fail('scene', `expected live, got ${r.state.scene}`);
  if (r.errors.length) fail('scene', `console: ${r.errors.join(' | ')}`);
  if (!r.state.btn) fail('scene', 'idea button not shown when live');
  await r.pg.focus('.idea-btn'); await r.pg.keyboard.press('Enter'); await r.pg.waitForTimeout(300);
  const sent = await r.pg.evaluate(() => [document.querySelector('figure.instrument').dataset.idea, document.querySelector('.idea-status').textContent]);
  if (sent[0] !== 'sent' || !sent[1]) fail('scene', 'keyboard idea did not start the sequence');
  await r.ctx.close(); }
for (const [label, q, opts] of [['scene=off', '?scene=off', {}], ['reduced motion', '', { reducedMotion: 'reduce' }]]) {
  const r = await sceneState(q, opts);
  if (r.state.scene === 'live' || r.state.img === '0') fail('scene', `${label}: the live scene should not load`);
  if (r.state.btn) fail('scene', `${label}: idea button should stay hidden`);
  await r.ctx.close();
}
{ // A failed scene download must leave the still image in place.
  const ctx = await gl.newContext({ viewport: { width: 1440, height: 900 } }); const pg = await ctx.newPage();
  await pg.route('**/_astro/stage.*.js', (rt) => rt.abort());
  await pg.goto(origin + BASE + '?scene=full'); await pg.waitForTimeout(3000);
  const st = await pg.evaluate(() => [document.querySelector('figure.instrument').dataset.scene, getComputedStyle(document.querySelector('figure.instrument img')).opacity]);
  if (st[0] !== 'failed' || st[1] !== '1') fail('scene', `blocked download should keep the still (got ${st.join(', ')})`);
  await ctx.close(); }
{ // Core page: live exploded view, the part list drives it, and the assemble button toggles.
  const r = await sceneState('core/?scene=full');
  if (r.state.scene !== 'live') fail('core scene', `expected live, got ${r.state.scene}`);
  if (r.errors.length) fail('core scene', `console: ${r.errors.join(' | ')}`);
  await r.pg.evaluate(() => document.getElementById('part-03').scrollIntoView({ block: 'center' })); await r.pg.waitForTimeout(600);
  if (!(await r.pg.evaluate(() => document.getElementById('part-03').classList.contains('on')))) fail('core scene', 'scrolling to part 03 did not select it');
  await r.pg.focus('.assemble'); await r.pg.keyboard.press('Enter');
  if ((await r.pg.getAttribute('.assemble', 'aria-pressed')) !== 'true') fail('core scene', 'assemble button did not toggle');
  await r.ctx.close(); }
{ // A project page: the instrument goes live and shows the project's parts.
  const r = await sceneState('work/maispend/?scene=full');
  if (r.state.scene !== 'live') fail('project scene', `expected live, got ${r.state.scene}`);
  if (r.errors.length) fail('project scene', `console: ${r.errors.join(' | ')}`);
  const parts = await r.pg.getAttribute('figure.instrument', 'data-parts');
  if (parts !== '01,02,03,04') fail('project scene', `unexpected parts ${parts}`);
  await r.ctx.close(); }
{ // Path: the year buttons and slider change the role shown.
  const r = await sceneState('path/?scene=full');
  if (r.state.scene !== 'live') fail('path scene', `expected live, got ${r.state.scene}`);
  await r.pg.click('.ticks button[data-i="0"]');
  const shown = await r.pg.locator('.now article:not([hidden]) h2').textContent();
  if (shown?.trim() !== 'Mobile App Developer') fail('path', `year 2019 shows "${shown}"`);
  await r.pg.focus('#year'); await r.pg.keyboard.press('End');
  if ((await r.pg.locator('.now article:not([hidden]) h2').textContent())?.trim() !== 'Software Developer') fail('path', 'slider End key did not reach today');
  if (r.errors.length) fail('path scene', `console: ${r.errors.join(' | ')}`);
  await r.ctx.close(); }
{ // Lab: every fault walks to a sensible end state, by keyboard.
  const r = await sceneState('lab/payment/?scene=full');
  if (r.state.scene !== 'live') fail('lab scene', `expected live, got ${r.state.scene}`);
  for (const [fault, end] of [['none', 'paid'], ['duplicate', 'paid'], ['closed-tab', 'paid'], ['bad-signature', 'pending']]) {
    await r.pg.check(`input[value="${fault}"]`);
    for (let k = 0; k < 12; k++) { if (await r.pg.isDisabled('#next')) break; await r.pg.focus('#next'); await r.pg.keyboard.press('Enter'); }
    const got = await r.pg.textContent('#order');
    if (got !== end) fail('lab', `${fault}: order ended "${got}", expected "${end}"`);
  }
  if (r.errors.length) fail('lab scene', `console: ${r.errors.join(' | ')}`);
  await r.ctx.close(); }
await gl.close();
console.log('  checked live, keyboard, off, reduced motion, failed download, core, project, path, lab');
await browser.close(); server.close();
console.log(failures ? `\n${failures} problem(s)` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
