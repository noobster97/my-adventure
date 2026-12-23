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
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.png': 'image/png', '.wasm': 'application/wasm', '.mp4': 'video/mp4', '.json': 'application/json' };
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

await Promise.all([['desktop', { width: 1440, height: 900 }, true], ['phone', { width: 390, height: 844 }, true], ['no-js', { width: 1280, height: 800 }, false]].map(async ([label, viewport, js]) => {
  // The accessibility scan checks settled pages, so the desktop pass runs without motion (and so without 3D).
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
  console.log(`${label}: checked ${routes.length} routes`);
}));

// What people actually do on the page.
const open = async (path = '', opts = {}) => { const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts }); const pg = await ctx.newPage(); pg.on('pageerror', (e) => fail(path, e.message)); await pg.goto(origin + BASE + path); return pg; };
const check = (ok, what) => (ok ? console.log(`  ✓ ${what}`) : fail('home', what));
const ready = (pg) => pg.waitForFunction(() => document.documentElement.classList.contains('ready'), null, { timeout: 45000 });
await Promise.all([
  (async () => { // old addresses
    const pg = await open('404.html');
    for (const [from, to] of [['core/', '#work'], ['work/', '#work'], ['services/', '#prices'], ['path/', '#about'], ['contact/', '#contact'], ['lab/', '#work'], ['#/rates', '#prices']]) { await pg.goto('about:blank'); await pg.goto(origin + BASE + from); await pg.waitForURL((u) => u.hash === to, { timeout: 8000 }).catch(() => {}); check(new URL(pg.url()).hash === to, `${from} goes to ${to}`); }
  })(),
  (async () => { // the street
    const pg = await open('?shop=Klinik%20Aisyah&type=clinic'); await ready(pg);
    check((await pg.textContent('#lot-said')) === 'Klinik Aisyah is on the street.', 'a shared link opens with the shop already named');
    await pg.evaluate(() => street.stop());
    await pg.evaluate(() => { const w = document.querySelector('#work'); scrollTo({ top: ((w.offsetHeight - innerHeight) * 3) / 8.5, behavior: 'instant' }); }); await pg.waitForTimeout(500);
    check((await pg.textContent('.stop.on h2')) === 'Design Web Visualizer', 'scrolling reaches the third shop'); check(await pg.evaluate(() => document.querySelectorAll('.stop:not([inert])').length === 1), 'only the shop in view can be focused');
    await pg.click('.stop.on .in'); await pg.waitForURL('**/work/design-web-visualizer/'); check(true, 'See this project opens its page');
  })(),
  (async () => { // the weather and the ride
    const pg = await open(); await ready(pg); await pg.evaluate(() => street.stop());
    await pg.click('#rain'); check((await pg.getAttribute('#rain', 'aria-pressed')) === 'true' && (await pg.evaluate(() => { street.run(4); return street.falling; })) === 1, 'the rain button makes it rain');
    await pg.evaluate(() => street.setRain(0)); await pg.click('#ride-on'); await pg.waitForSelector('#ride:not([hidden])'); await pg.waitForFunction(() => document.querySelector('#ride-what').textContent === 'Four teh tarik'); await pg.keyboard.down('ArrowUp');
    const moved = await pg.evaluate(() => { const a = street.ride.p.x; street.run(2); return street.ride.p.x - a; }); await pg.keyboard.up('ArrowUp'); check(moved > 6, 'the up key rides forward');
    // An autopilot follows the gates, so all five deliveries are really possible.
    const done = await pg.evaluate(() => { const r = street.ride; for (let t = 0; t < 90 && !r.st.done; t += 1 / 30) { const p = r.p; let d = Math.atan2(5.4 - p.z, r.gate.position.x - p.x) - p.h; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; r.keys.gas = p.v < (Math.abs(d) > 0.6 ? 4 : 9) ? 1 : 0; r.keys.steer = Math.max(-1, Math.min(1, d * 2)); street.run(1 / 30, t); } return r.st.done; }); check(done, 'all five orders can be delivered');
    await pg.fill('#ride-card input', 'Kopi Pak Man'); await pg.click('#ride-card form button'); check((await pg.textContent('#ride-card h3')) === 'The key is yours, Kopi Pak Man.', 'the last parcel opens the visitor’s shop'); await pg.keyboard.press('Escape');
    check(await pg.evaluate(() => document.querySelector('#ride').hidden && !document.documentElement.classList.contains('riding') && document.activeElement.id === 'ride-on' && document.querySelector('#lot-name').value === 'Kopi Pak Man'), 'Escape gets off, and the shop keeps its name');
  })(),
  ...[['live', 'cafe', {}], ['still', 'salon', { reducedMotion: 'reduce' }], ['phone', 'clinic', { viewport: { width: 360, height: 640 } }]].map(async ([how, kind, opts]) => { // the visitor's own shop, from the phone to the counter and back
    const pg = await open(`?shop=Kopi%20Pak%20Man&type=${kind}`, opts); if (how !== 'still') await ready(pg); await pg.evaluate(() => window.street?.stop?.()); await pg.click('.lot [data-inside]'); await pg.waitForSelector('#counter[open]'); await pg.waitForTimeout(1800);
    if (how === 'still') { await pg.addScriptTag({ content: axeSource }); const v = await pg.evaluate(async () => (await window.axe.run('#counter', { resultTypes: ['violations'] })).violations.map((x) => `${x.id} (${x.nodes.map((n) => n.target.join(' ')).join('; ')})`)); check(!v.length, `inside the shop is accessible ${v}`); }
    await pg.click('.items li:first-child button'); if (kind === 'salon') await pg.click('.time:not(:disabled)'); await pg.click('#phone .send'); await pg.waitForFunction(() => document.querySelectorAll('.tix').length === 3 && /boss/.test(document.querySelector('#counter-say').textContent)); check(true, `${how}: an order on the phone reaches the counter`);
    const before = await pg.textContent('#till-count'); await pg.waitForSelector('.tix.mine .do'); while (await pg.locator('.tix.mine .do').count()) await pg.click('.tix.mine .do');
    check((await pg.locator('.track .was').count()) === (await pg.locator('.track li').count()), `${how}: the phone follows every step`); await pg.waitForFunction((n) => Number(document.querySelector('#till-count').textContent) === Number(n) + 1 && !document.querySelector('.tix.mine'), before); check(true, `${how}: the finished job is counted and cleared`);
    await pg.hover('#counter-want'); check(decodeURIComponent(await pg.getAttribute('#counter-want', 'href')).includes('Kopi Pak Man'), `${how}: the WhatsApp message names the shop`);
    const over = await pg.evaluate(() => { const d = document.querySelector('.deal').getBoundingClientRect(), v = document.querySelector('.dev:not([style*=none])').getBoundingClientRect(); return d.bottom <= innerHeight + 1 && d.right <= innerWidth + 1 && document.querySelector('#counter').scrollWidth <= innerWidth + 1; }); check(over, `${how}: everything fits`);
    await pg.keyboard.press('Escape'); await pg.waitForFunction(() => !document.querySelector('#counter').open && !document.documentElement.classList.contains('inside') && document.activeElement.hasAttribute('data-inside'), null, { timeout: 4000 }).then(() => check(true, `${how}: Escape leaves the shop`), () => check(false, `${how}: Escape leaves the shop`));
  }),
  (async () => { // reduced motion: pictures, no 3D
    const pg = await open('', { reducedMotion: 'reduce' }); check(await pg.evaluate(() => !document.documentElement.classList.contains('live')), 'reduced motion gets the picture version'); check((await pg.locator('.stop .in:visible').count()) === 8, 'all eight shops are listed without 3D');
  })(),
  (async () => { // the bill
    const pg = await open('?flat'); const total = () => pg.textContent('#total'); check((await total()) === 'RM 1,800', 'the bill starts with the business website');
    for (const id of ['sys-business', 'web-landing', 'addon-page', 'care-basic']) await pg.click(`#order label:has([value="${id}"])`); await pg.click('.qty button >> nth=1');
    check((await total()) === 'from RM 10,100' && (await pg.textContent('#mon')) === 'RM 150/mo', `adds up: ${await total()}`); await pg.hover('#send'); check(decodeURIComponent(await pg.getAttribute('#send', 'href')).includes('Landing Page: RM 800'), 'WhatsApp message carries the order');
  })(),
  (async () => { // the form: sends nothing for real
    const pg = await open('?flat'); let sent = ''; await pg.route('https://api.web3forms.com/**', (r) => { sent = r.request().postData(); return r.fulfill({ json: { success: true } }); });
    await pg.fill('#cf-name', 'Test'); await pg.fill('#cf-email', 'test@example.com'); await pg.fill('#cf-msg', 'Hello'); await pg.click('#contact-form [type=submit]'); await pg.waitForFunction(() => /^Sent/.test(document.querySelector('.status').textContent)); check(/Hello/.test(sent), 'contact form sends and says so');
  })(),
  ...[[1280, 640], [1024, 768], [820, 1180], [360, 640], [844, 390]].map(async ([width, height]) => { // awkward screens
    const pg = await open('', { viewport: { width, height } }); await ready(pg); await pg.evaluate(() => street.stop()); const at = `${width}x${height}`;
    const hero = await pg.evaluate(() => { const b = (s) => document.querySelector(s).getBoundingClientRect(), l = b('.lot'), h = b('.hero h1'), t = b('.top'), p = b('.hero .lead'), hit = (x, y) => x.left < y.right && y.left < x.right && x.top < y.bottom - 1 && y.top < x.bottom - 1; return [l.bottom <= innerHeight + 1 && 'fits', !hit(h, l) && !hit(p, l) && !hit(h, p) && h.top >= t.bottom - 6 && 'clear'].filter(Boolean).join(); }); check(hero === 'fits,clear', `${at} opening screen fits (${hero})`);
    await pg.evaluate(() => { const w = document.querySelector('#work'); scrollTo({ top: ((w.offsetHeight - innerHeight) * 2) / 8.5, behavior: 'instant' }); }); await pg.waitForSelector('.stop.on'); await pg.waitForTimeout(700);
    check(await pg.evaluate(() => { const s = document.querySelector('.stop.on').getBoundingClientRect(), d = document.querySelector('.dir').getBoundingClientRect(); return (!d.height || s.bottom <= d.top + 1) && s.bottom <= innerHeight; }), `${at} captions fit`);
    // The kerb (z = 3) must be drawn above every caption, and the rooftop signs below the header.
    const kerb = await pg.evaluate(() => { street.snap(3); const y = street.screenY(3); return [Math.round(y), Math.round(document.querySelector('.stop.on').getBoundingClientRect().top)]; }); check(kerb[0] <= kerb[1] + 1, `${at} captions stay on the road (kerb ${kerb[0]}, text ${kerb[1]})`);
    if (process.env.SHOTS) { await pg.evaluate(() => { street.stop(); street.snap(3); }); await pg.screenshot({ path: `${process.env.SHOTS}/z_${at}_w.png`, animations: 'disabled' }); await pg.evaluate(() => { scrollTo({ top: 0, behavior: 'instant' }); }); await pg.waitForFunction(() => !document.querySelector(".walking")); await pg.evaluate(() => { street.stop(); street.snap(3); }); await pg.screenshot({ path: `${process.env.SHOTS}/z_${at}.png`, animations: 'disabled' }); }
  }),
]);
await browser.close(); server.close();
console.log(failures ? `\n${failures} problem(s)` : '\nAll good'); process.exit(failures ? 1 : 0);
