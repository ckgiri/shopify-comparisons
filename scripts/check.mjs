// Checks page structure, local links, facts.csv and the calculator.
// Usage: node scripts/check.mjs          (fails on errors)
//        node scripts/check.mjs --stale  (fails if a fact is over 90 days old)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const daysOld = (d) => (Date.now() - Date.parse(d)) / 86400000;
const errors = [];

// facts.csv
const [head, ...rows] = read('data/facts.csv').trim().split(/\r?\n/)
  .map((l) => [...l.matchAll(/(?:^|,)(?:"([^"]*)"|([^,]*))/g)].map((m) => m[1] ?? m[2]));
const facts = rows.map((r, i) => {
  if (r.length !== head.length) errors.push(`facts.csv line ${i + 2}: ${r.length} columns, expected ${head.length}`);
  return Object.fromEntries(head.map((h, j) => [h, r[j]]));
});
const ids = new Set();
for (const f of facts) {
  if (ids.has(f.id)) errors.push(`facts.csv: duplicate id ${f.id}`);
  ids.add(f.id);
  if (!['official', 'reported'].includes(f.label)) errors.push(`facts.csv ${f.id}: bad label`);
  if (!/^https:\/\//.test(f.source ?? '')) errors.push(`facts.csv ${f.id}: bad source`);
  if (!/^\d{4}-\d\d-\d\d$/.test(f.checked ?? '')) errors.push(`facts.csv ${f.id}: bad date`);
}

if (process.argv.includes('--stale')) {
  const old = facts.filter((f) => daysOld(f.checked) > 90);
  old.forEach((f) => console.log(`- [ ] ${f.id}: ${f.value} (checked ${f.checked}) ${f.source}`));
  process.exit(old.length ? 1 : 0);
}

// pages
const pages = readdirSync(join(root, 'comparisons')).map((f) => `comparisons/${f}`);
const readme = read('README.md');
for (const p of pages) {
  const text = read(p);
  for (const need of ['**Verdict:', '*Checked: ', '## Side by side', '## What it costs', '## Choose ', '## In short', '## The main differences', '## Which one fits you?', '## Mistakes to avoid', '## FAQ', '## Related comparisons', '## Sources'])
    if (!text.includes(need)) errors.push(`${p}: missing "${need}"`);
  if (!readme.includes(`(${p})`)) errors.push(`${p}: not linked from README.md`);
}
for (const p of ['README.md', 'GLOSSARY.md', 'CONTRIBUTING.md', ...pages])
  for (const [, link] of read(p).matchAll(/\]\((?!https?:|#)([^)#]+)/g))
    if (!existsSync(join(root, dirname(p), link))) errors.push(`${p}: broken link ${link}`);

// calculator: prices match facts.csv, and totals match the tables in the plans page
const { PLANS, costs } = createRequire(import.meta.url)('../calculator/calc.js');
for (const plan of PLANS)
  for (const b of ['yearly', 'monthly']) {
    const f = facts.find((x) => x.id === `shopify-${plan.name.toLowerCase()}-${b}`);
    if (f?.value !== `$${plan[b]}`) errors.push(`calc.js: ${plan.name} ${b} does not match facts.csv`);
  }
const plansPage = read('comparisons/basic-vs-grow-vs-advanced.md');
const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
const [own, other] = plansPage.split('**With another payment provider**');
for (const [part, payments] of [[own, 'shopify'], [other, 'other']])
  for (const [, s, ...cells] of part.matchAll(/^\| (\$[\d,]+) \| (\S+) \| (\S+) \| (\S+) \|$/gm)) {
    const sales = Number(s.replace(/\D/g, ''));
    const want = costs({ sales, order: 0, billing: 'yearly', payments }).map((c) => usd(c.total)).join();
    const got = cells.map((c) => c.replace(/\*/g, '')).join();
    if (got !== want) errors.push(`plans page ${payments} ${s}: page says ${got}, calculator says ${want}`);
  }

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`OK: ${pages.length} pages, ${facts.length} facts`);
