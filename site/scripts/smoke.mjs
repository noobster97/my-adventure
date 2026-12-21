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
// Redirect pages are not in the sitemap; check they forward to the right scene.
const page = async (opts = {}) => { const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts }); const pg = await ctx.newPage(); const errors = []; pg.on('pageerror', (e) => errors.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errors.push(m.text())); return { ctx, pg, errors }; };
console.log('\none page');
{ const { ctx, pg } = await page();
  for (const [from, hash] of [['core/', '#build'], ['work/', '#work'], ['services/', '#services'], ['path/', '#about'], ['contact/', '#contact'], ['work/maigambar/', '#work/maigambar']]) {
    await pg.goto(origin + BASE + from); await pg.waitForURL(`**/my-adventure/${hash}`, { timeout: 4000 }).catch(() => fail(from, `did not forward to ${hash}`));
  }
  for (const old of ['lab/', 'lab/payment/']) { await pg.goto(origin + BASE + old); await pg.waitForURL('**/my-adventure/#top', { timeout: 4000 }).catch(() => fail(old, 'did not forward to the home page')); }
  // Old hash links from the previous site land on the matching scene.
  for (const [hash, to] of [['#/work', '#work'], ['#/rates', '#services'], ['#experience', '#about']]) {
    await pg.goto('about:blank'); await pg.goto(origin + BASE + hash); if ((await pg.evaluate(() => location.hash)) !== to) fail(hash, `expected ${to}`);
  }
  await ctx.close(); }
// The phone number and email address never appear in the pages; the buttons put them together on click.
{ const { readdir } = await import('node:fs/promises');
  const files = (await readdir(DIST, { recursive: true })).filter((f) => /\.(html|js|xml)$/.test(f));
  for (const f of files) { const t = await readFile(join(DIST, f), 'utf8'); if (/1114648597|11-1464|muhammadsyafiq1102/.test(t)) fail(f, 'phone number or email address in the page'); }
  const { ctx, pg } = await page(); await pg.goto(origin + BASE + '?film=off');
  await pg.hover('#contact .ways a[data-wa]'); const wa = await pg.getAttribute('#contact .ways a[data-wa]', 'href');
  if (!/^https:\/\/wa\.me\/601114648597\?text=/.test(wa || '')) fail('contact', `WhatsApp button link is ${wa}`);
  await pg.hover('#contact .ways a[data-mail]'); const mail = await pg.getAttribute('#contact .ways a[data-mail]', 'href');
  if (!(mail || '').startsWith('mailto:muhammadsyafiq1102@gmail.com')) fail('contact', `email button link is ${mail}`);
  // The contact form sends to Syafiq's email through Web3Forms (stubbed here: nothing is really sent).
  { let sent = null;
    await pg.route('https://api.web3forms.com/**', (rt) => { sent = { url: rt.request().url(), body: Object.fromEntries([...(rt.request().postData() || '').matchAll(/name="([^"]+)"\r\n\r\n([^\r]*)/g)].map((m) => [m[1], m[2]])) }; rt.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true,"message":"Email sent successfully!"}' }); });
    await pg.fill('#contact-form [name="name"]', 'Test'); await pg.fill('#contact-form [name="email"]', 'test@example.com'); await pg.fill('#cf-msg', 'Hello');
    await pg.click('#contact-form button[type="submit"]'); await pg.waitForTimeout(500);
    if (!sent || sent.url !== 'https://api.web3forms.com/submit' || !sent.body.access_key || sent.body.message !== 'Hello' || sent.body.email !== 'test@example.com') fail('contact form', `sent ${JSON.stringify(sent)}`);
    if (!/sent/.test(await pg.textContent('#contact-form .status'))) fail('contact form', 'no thank-you after sending');
    await pg.unroute('https://api.web3forms.com/**');
    // If sending fails, the page says so and stays put (no email app opens).
    await pg.route('https://api.web3forms.com/**', (rt) => rt.fulfill({ status: 429, contentType: 'application/json', body: '{"success":false,"message":"Too many requests"}' }));
    await pg.fill('#contact-form [name="name"]', 'Test'); await pg.fill('#contact-form [name="email"]', 'test@example.com'); await pg.fill('#cf-msg', 'Hello');
    const before = pg.url(); await pg.click('#contact-form button[type="submit"]'); await pg.waitForTimeout(500);
    if (pg.url() !== before || !/didn’t send/.test(await pg.textContent('#contact-form .status'))) fail('contact form', 'a failed send did not say so');
    await pg.evaluate(() => { document.querySelector('#contact-form').reset(); delete document.querySelector('#cf-msg').dataset.auto; });
    await pg.unroute('https://api.web3forms.com/**'); }
  // The instant estimate adds up from the rate card and fills the WhatsApp message and the contact form.
  await pg.check('input[value="web-business"]'); await pg.check('input[value="care-pro"]'); await pg.check('input[value="addon-page"]'); await pg.fill('[data-qty-for="addon-page"]', '2');
  const [once, month] = [await pg.textContent('#est-once'), await pg.textContent('#est-month')];
  if (once !== 'RM 2,100' || month !== 'RM 450') fail('estimate', `got ${once} / ${month}, expected RM 2,100 / RM 450`);
  const msg = await pg.getAttribute('#est-send', 'data-wa');
  if (!msg?.includes('Business Website') || !msg.includes('Today: RM 2,100')) fail('estimate', 'WhatsApp message missing the estimate');
  if (!(await pg.inputValue('#cf-msg')).includes('Business Website')) fail('estimate', 'contact form did not pick up the estimate');
  // The estimate says what would be built, part by part, and tells the instrument which parts to light and which
  // cables to plug in ('estimate' event).
  const built = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('#est-build li')].map((li) => [li.dataset.part, li.classList.contains('off') ? '' : li.querySelector('[data-what]').textContent])));
  if (!built.ui?.includes('Business website') || built.backend || !built.hosting?.includes('Updates')) fail('estimate parts', JSON.stringify(built));
  await pg.evaluate(() => { const i = document.querySelector('input[value="addon-payment"]'); i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); });
  if (await pg.evaluate(() => document.querySelector('#est-build li[data-part="plugs"]').classList.contains('off'))) fail('estimate parts', 'online payment did not add an integration');
  await ctx.close(); }
// The film: menu links glide to scenes (and on to the ordinary sections after it), keyboard focus brings its scene on
// screen, projects open as sheets.
{ const { ctx, pg, errors } = await page({ reducedMotion: 'no-preference' });
  await pg.goto(origin + BASE + '?scene=off');
  if (!(await pg.evaluate(() => document.documentElement.classList.contains('film')))) fail('film', 'film did not start');
  const cur = () => pg.evaluate(() => document.querySelector('main.film > .scene.cur')?.id);
  const top = (id) => pg.evaluate((i) => Math.round(document.getElementById(i).getBoundingClientRect().top), id);
  await pg.click('.site-header nav a[data-nav="services"]'); await pg.waitForTimeout(4000);
  if (Math.abs(await top('services')) > 2) fail('film', `menu "Services" left Services at ${await top('services')}px`);
  if ((await pg.getAttribute('.site-header nav a[data-nav="services"]', 'aria-current')) === null) fail('film', 'menu does not mark Services as current');
  // Past the film, its layers are off screen and not drawn: nothing of the instrument or Work sits over the page.
  if (!(await pg.evaluate(() => document.documentElement.hasAttribute('data-past')))) fail('film', 'film layers still drawn on Services');
  const hit = await pg.evaluate(() => { const r = document.querySelector('#est-form label').getBoundingClientRect(); return document.elementFromPoint(r.x + 10, r.y + r.height / 2)?.closest('#services') != null; });
  if (!hit) fail('film', 'something sits in front of the estimate');
  await pg.click('.site-header a[data-nav="top"]'); await pg.waitForTimeout(4000);
  if ((await cur()) !== 'top') fail('film', `brand link showed ${await cur()}`);
  await pg.focus('#work a[data-open="design-web-visualizer"]'); await pg.waitForTimeout(400);
  if ((await cur()) !== 'work') fail('film', 'focusing a project did not bring Work on screen');
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(700);
  if (!(await pg.evaluate(() => document.querySelector('#sheet-design-web-visualizer')?.open))) fail('film', 'Open project did not open its sheet');
  if ((await pg.evaluate(() => location.hash)) !== '#work/design-web-visualizer') fail('film', 'sheet did not set its address');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(500);
  if (await pg.evaluate(() => !!document.querySelector('dialog[open]'))) fail('film', 'Escape did not close the sheet');
    await pg.goto(origin + BASE + '?scene=off#work/maispend'); await pg.waitForTimeout(900);
  if (!(await pg.evaluate(() => document.querySelector('#sheet-maispend')?.open))) fail('film', 'a #work/<project> link did not open the sheet');
  if (errors.length) fail('film', `console: ${errors.join(' | ')}`);
  await ctx.close(); }
{ // Phone: the menu opens and a link closes it.
  const { ctx, pg } = await page({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
  await pg.goto(origin + BASE + '?scene=off'); await pg.click('.site-header .menu');
  if (!(await pg.isVisible('.site-header nav a[data-nav="work"]'))) fail('phone menu', 'menu did not open');
  await pg.click('.site-header nav a[data-nav="work"]'); await pg.waitForTimeout(4000);
  if (await pg.isVisible('.site-header nav a[data-nav="work"]')) fail('phone menu', 'menu did not close');
  if ((await pg.evaluate(() => document.querySelector('main.film > .scene.cur')?.id)) !== 'work') fail('phone menu', 'Work link did not reach Work');
  await ctx.close(); }

// The live instrument: needs software WebGL here, so it runs in its own browser.
console.log('\nscene');
const gl = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const FIG = 'figure.stage3d, figure.instrument';
const sceneState = async (query, opts = {}) => {
  const ctx = await gl.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  const pg = await ctx.newPage(); const errors = [];
  pg.on('console', (m) => m.type() === 'error' && errors.push(m.text())); pg.on('pageerror', (e) => errors.push(e.message));
  await pg.goto(origin + BASE + query);
  await pg.waitForFunction((f) => ['live', 'failed', 'lost'].includes(document.querySelector(f)?.dataset.scene), FIG, { timeout: 45000 }).catch(() => {});
  await pg.waitForTimeout(500);
  const state = await pg.evaluate((f) => ({ scene: document.querySelector(f)?.dataset.scene, img: getComputedStyle(document.querySelector(f + ' img') || document.querySelector('figure img')).opacity }), FIG);
  return { pg, ctx, state, errors };
};
{ const r = await sceneState('?scene=full');
  if (r.state.scene !== 'live') fail('scene', `expected live, got ${r.state.scene}`);
  if (r.errors.length) fail('scene', `console: ${r.errors.join(' | ')}`);
  // Scrolling through "how I build" and into Work hides the 3D under the solid Work scene.
  await r.pg.evaluate(() => scrollTo(0, window.__film.at('work', 1.5))); await r.pg.waitForTimeout(4000);
  if ((await r.pg.evaluate(() => [document.getElementById('work').style.transform, document.getElementById('work').style.opacity].join())) !== 'none,1') fail('scene', 'Work page does not fill the view');
  // After the film the page scrolls on: Services follows Work up from below, with no cut.
  await r.pg.evaluate(() => scrollTo(0, (window.__filmTotal + 0.5) * innerHeight)); await r.pg.waitForTimeout(1500);
  const seam = await r.pg.evaluate(() => [document.getElementById('work').getBoundingClientRect().bottom, document.getElementById('services').getBoundingClientRect().top].map(Math.round));
  if (Math.abs(seam[0] - seam[1]) > 2) fail('scene', `Work and Services do not meet: ${seam}`);
  if (r.errors.length) fail('scene', `console after scrolling: ${r.errors.join(' | ')}`);
  await r.ctx.close(); }
{ // The instrument's controls: the ball starts a project (on to Contact, message box ready); the lens opens the simple view.
  const r = await sceneState('?scene=full'); await r.pg.waitForTimeout(3000);
  const ball = await r.pg.evaluate(() => document.querySelector('figure.stage3d').__where('idea'));
  await r.pg.mouse.click(ball.x, ball.y);
  await r.pg.waitForFunction(() => document.activeElement?.id === 'cf-msg', null, { timeout: 20000 }).catch(() => fail('controls', 'the ball did not lead to the contact form'));
  await r.pg.evaluate(() => window.__film.go('top')); await r.pg.waitForTimeout(9000);
  const lens = await r.pg.evaluate(() => document.querySelector('figure.stage3d').__where('lens'));
  await r.pg.mouse.click(lens.x, lens.y);
  await r.pg.waitForURL(/film=off/, { timeout: 10000 }).catch(() => fail('controls', 'the lens did not open the simple view'));
  if (r.errors.length) fail('controls', `console: ${r.errors.join(' | ')}`);
  await r.ctx.close(); }
for (const [label, q, opts] of [['scene=off', '?scene=off', {}], ['reduced motion', '', { reducedMotion: 'reduce' }]]) {
  const r = await sceneState(q, opts);
  if (r.state.scene === 'live') fail('scene', `${label}: the live scene should not load`);
  await r.ctx.close();
}
{ // A failed scene download must leave the still image in place.
  const ctx = await gl.newContext({ viewport: { width: 1440, height: 900 } }); const pg = await ctx.newPage();
  await pg.route('**/_astro/stage.*.js', (rt) => rt.abort());
  await pg.goto(origin + BASE + '?scene=full'); await pg.waitForTimeout(3000);
  const st = await pg.evaluate(() => [document.querySelector('figure.stage3d').dataset.scene, getComputedStyle(document.querySelector('figure.stage3d .s-arrival')).opacity]);
  if (st[0] !== 'failed' || st[1] !== '1') fail('scene', `blocked download should keep the still (got ${st.join(', ')})`);
  await ctx.close(); }
await gl.close();
console.log('  checked live + scroll, controls, off, reduced motion, failed download');
await browser.close(); server.close();
console.log(failures ? `\n${failures} problem(s)` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
