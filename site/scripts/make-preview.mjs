// Turns the PREVIEW build (dist-preview/) into a folder of plain files with relative links, for a private preview host.
// Usage: PREVIEW=1 npx astro build && node scripts/make-preview.mjs
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, dirname, posix } from 'node:path';
const ROOT = 'dist-preview';
const walk = async (d) => (await Promise.all((await readdir(d, { withFileTypes: true })).map((e) => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]))).flat();
const files = await walk(ROOT);
const rel = (fromFile, target) => { let r = posix.relative(posix.dirname(relative(ROOT, fromFile).split('\\').join('/')), target); return r || './'; };
// Absolute site path -> file path. "/" -> index.html, "/work/" -> work.html, "/assets/x.js" -> assets/x.js
const toFile = (p) => { const [path, hash = ''] = p.split('#'); let f = path.replace(/^\//, '');
  if (f === '' ) f = 'index.html'; else if (f.endsWith('/')) f = f.slice(0, -1) + '.html'; else if (!/\.[a-z0-9]+$/i.test(f)) f += '.html';
  return f + (hash ? '#' + hash : ''); };
for (const f of files) {
  if (f.endsWith('.html')) {
    let s = await readFile(f, 'utf8');
    s = s.replace(/(href|src|action|data-screen)="(\/[^"]*)"/g, (_m, a, p) => `${a}="${rel(f, toFile(p))}"`);
    s = s.replace(/srcset="([^"]+)"/g, (_m, set) => `srcset="${set.split(',').map((x) => { const [u, w] = x.trim().split(/\s+/); return `${u.startsWith('/') ? rel(f, toFile(u)) : u} ${w ?? ''}`.trim(); }).join(', ')}"`);
    s = s.replace(/data-base="\/"/g, `data-base="${posix.dirname(relative(ROOT, f)) === '.' ? './' : '../'.repeat(relative(ROOT, f).split('/').length - 1)}" data-links="file"`);
    s = s.replace(/import\("\/assets\//g, `import("${rel(f, 'assets/')}/`).replace(/from"\/assets\//g, `from"${rel(f, 'assets/')}/`);
    s = s.replace('</title>', '</title><meta name="claude:search" content="A private preview of a developer portfolio website. Each project is a shop on a 3D street that goes from morning to night as you scroll, with a menu of prices, a live database demo and a contact form.">');
    await writeFile(f, s);
  } else if (/\.(css|js)$/.test(f)) {
    let s = await readFile(f, 'utf8');
    // A font named in a script is loaded relative to the page, so point it at the script's own folder instead.
    if (f.endsWith('.js')) s = s.replace(/(["'`])\/assets\/([^"'`]+\.woff2)\1/g, 'new URL("./$2",import.meta.url).href').replace('return`/`+e', 'return new URL(`../`+e,import.meta.url).href');
    s = s.replace(/url\(\/assets\//g, 'url(./').replace(/(["'`(])\/assets\//g, '$1./');
    await writeFile(f, s);
  }
}
const left = [];
for (const f of files.filter((x) => /\.(html|css|js)$/.test(x))) { const s = await readFile(f, 'utf8'); const m = s.match(/(?:href|src)="\/[^"]*"|url\(\/[^)]*\)|"\/assets\/[^"]*"/g); if (m) left.push(`${f}: ${m.slice(0, 3).join(' ')}`); }
console.log(`${files.length} files in ${ROOT}`); if (left.length) console.log('Absolute paths left:\n' + left.join('\n'));
