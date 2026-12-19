// Lists what is still missing or unconfirmed in the content, so nothing invented ever ships.
import { readdir, readFile } from 'node:fs/promises';
const dir = 'src/content/projects';
const want = ['role', 'year', 'problem', 'flow', 'decisions'];
for (const f of (await readdir(dir)).sort()) {
  const t = await readFile(`${dir}/${f}`, 'utf8');
  const missing = want.filter((k) => !new RegExp(`^${k}:`, 'm').test(t));
  const unverified = [...t.matchAll(/- text: "([^"]+)"\n\s+verified: false/g)].map((m) => m[1]);
  console.log(`${f.replace('.md', '')}\n  missing: ${missing.join(', ') || 'nothing'}${unverified.length ? `\n  unconfirmed (hidden): ${unverified.join(' / ')}` : ''}`);
}
const parts = await readFile('src/content/parts.yaml', 'utf8');
if (/# summary: to be written/.test(parts)) console.log('\nparts.yaml: part 06 "Next" still needs your words');
const exp = await readFile('src/content/experience.yaml', 'utf8');
if (!/OutSystems/i.test(exp.replace(/^#.*$/m, ''))) console.log('experience.yaml: OutSystems experience not placed yet');
