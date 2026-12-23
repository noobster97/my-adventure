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
  ...[['live', {}], ['still', { reducedMotion: 'reduce' }], ['phone', { viewport: { width: 360, height: 640 } }]].map(async ([how, opts]) => { // a quote, from the first question to the inbox. Nothing is sent for real.
    const pg = await open('', opts), threeD = how !== 'still'; let sent = [], up = how !== 'phone'; await pg.route('https://api.web3forms.com/**', (r) => { sent.push(r.request().postData()); return up ? r.fulfill({ json: { success: true } }) : r.abort(); });
    if (threeD) { await ready(pg); await pg.evaluate(() => { street.stop(); street.start = () => {}; }); } const step = () => pg.getAttribute('#quote', 'data-at'), next = () => pg.click('#q-next'), run = (s = 0.4) => threeD && pg.evaluate((n) => street.run(n), s);
    const fits = async (what) => { await pg.waitForTimeout(480); check(await pg.evaluate(() => { const n = document.querySelector('#q-next').getBoundingClientRect(), t = document.querySelector('#q-sum').getBoundingClientRect(), b = document.querySelector('#q-back').getBoundingClientRect(), a = document.querySelector('.ask'); return n.bottom <= innerHeight + 1 && n.right <= innerWidth + 1 && (!b.width || t.right <= b.left) && a.scrollWidth <= a.clientWidth + 1; }), `${how}: ${what} fits`); };
    const clean = async (what) => { if (how !== 'still') return; if (!(await pg.evaluate(() => !!window.axe))) await pg.addScriptTag({ content: axeSource }); const v = await pg.evaluate(async () => (await window.axe.run('#quote', { resultTypes: ['violations'] })).violations.map((x) => `${x.id} (${x.nodes.map((n) => n.target.join(' ')).join('; ')})`)); check(!v.length, `${what} is accessible ${v}`); };
    await pg.click('.hero [data-quote]'); await pg.waitForSelector('#quote[open]'); await next(); check((await step()) === 'shop', `${how}: a name is needed first`); await pg.fill('#q-name', 'Kopi Pak Man'); await pg.click('.kinds label:has([value=cafe])'); await clean('naming the shop'); await fits('the first question'); await next();
    await pg.click('.opt:has([data-pick=web-business])'); await pg.click('.opt:has([data-pick=web-landing])'); check((await pg.locator('[data-step=websites] :checked').count()) === 1, `${how}: only one website at a time`); await clean('choosing a website'); await next();
    await pg.click('.opt:has([data-pick=sys-business])'); await run(2); if (threeD) check(await pg.evaluate(() => street.height() > 12), `${how}: a system makes the shop taller`); await fits('choosing a system'); await next(); check((await pg.textContent('#q-next')) === 'Skip', `${how}: a question can be skipped`); await next();
    await pg.click('.opt:has([data-pick=addon-page])'); await pg.click('[data-step=add] .qty button >> nth=1'); await next(); await pg.click('.opt:has([data-pick=care-basic])'); await next();
    check((await pg.textContent('#q-total')) === 'from RM 10,100' && (await pg.textContent('#q-mon')) === 'RM 150/mo', `${how}: the quote adds up`); check((await pg.textContent('#total')) === 'from RM 10,100', `${how}: the price list agrees with the quote`); await clean('the quote'); await fits('the quote'); await next();
    await pg.fill('#q-who', 'Aminah'); await pg.fill('#q-reach', 'soon'); await next(); check(/WhatsApp number or an email/.test(await pg.textContent('#q-oops')) && !sent.length, `${how}: a reply address is needed`); await clean('the reply form'); await pg.fill('#q-reach', '012-345 6789'); await pg.hover('#q-wa'); check(/Kopi Pak Man[^]*Landing Page: RM 800[^]*Aminah/.test(decodeURIComponent(await pg.getAttribute('#q-wa', 'href'))), `${how}: the WhatsApp version carries the same quote`);
    const ride = async () => { await next(); for (let i = 0; i < 160 && !(await pg.isVisible('#q-done')); i++) { await run(); await pg.waitForTimeout(60); } return pg.textContent('#q-done h2'); };
    if (!up) { check((await ride()) === 'It didn’t send.', `${how}: a failed send is admitted`); check(decodeURIComponent(await pg.getAttribute('#q-done a', 'href')).includes('Landing Page'), `${how}: and WhatsApp takes over`); up = true; await pg.click('#q-done button'); check((await pg.inputValue('#q-who')) === 'Aminah', `${how}: trying again keeps the answers`); }
    check((await ride()) === 'Got it. Thank you!', `${how}: the quote is delivered`); check(/Kopi Pak Man/.test(sent.at(-1)) && /Landing Page: RM 800/.test(sent.at(-1)) && /012-345 6789/.test(sent.at(-1)) && sent.length === (how === 'phone' ? 2 : 1), `${how}: the message has the shop, the order and the number, once`); await clean('the thank you');
    await pg.waitForTimeout(700); check(await pg.evaluate(() => { const c = document.querySelector('#q-done').getBoundingClientRect(); return c.top >= 0 && c.bottom <= innerHeight && c.right <= innerWidth; }), `${how}: the thank you fits`);
    await pg.keyboard.press('Escape'); await pg.waitForFunction(() => !document.querySelector('#quote').open && !document.documentElement.classList.contains('quoting') && document.activeElement.hasAttribute('data-quote'), null, { timeout: 4000 }).then(() => check(true, `${how}: Escape goes back to the street`), () => check(false, `${how}: Escape goes back to the street`));
  }),
  (async () => { // reduced motion: pictures, no 3D
    const pg = await open('', { reducedMotion: 'reduce' }); check(await pg.evaluate(() => !document.documentElement.classList.contains('live')), 'reduced motion gets the picture version'); check((await pg.locator('.stop .in:visible').count()) === 8, 'all eight shops are listed without 3D');
  })(),
  (async () => { // the bill
    const pg = await open('?flat'); const total = () => pg.textContent('#total'); check((await total()) === 'RM 0', 'the bill starts empty');
    for (const id of ['sys-business', 'web-landing', 'addon-page', 'care-basic']) await pg.click(`#order label:has([value="${id}"])`); await pg.click('#lines .qty button >> nth=1'); check(await pg.evaluate(() => !!document.activeElement.closest('#lines .qty')), 'the + button keeps the focus');
    check((await total()) === 'from RM 10,100' && (await pg.textContent('#mon')) === 'RM 150/mo', `adds up: ${await total()}`); await pg.click('#send'); await pg.waitForSelector('#quote[open]'); check((await pg.getAttribute('#quote', 'data-at')) === 'paper' && (await pg.textContent('#q-total')) === 'from RM 10,100', 'Get this quote opens the finished quote');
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
