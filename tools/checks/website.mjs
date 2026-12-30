// What the website has to carry, and what it must not. Run after `npm run build`.
import { readdirSync, readFileSync } from 'node:fs';

const files = readdirSync('dist/assets'), has = (re) => files.some((f) => re.test(f)), problems = [];
const code = (f) => readFileSync(`dist/assets/${f}`, 'utf8');
if (has(/^Trial-/)) problems.push('the trial belongs to the Windows version');
if (!has(/^FightScreen-/)) problems.push('the new fight is missing');
const drawn = readdirSync('src/assets/figures', { withFileTypes: true }).filter((d) => d.isDirectory()).length;
const sheets = files.filter((f) => /\.way-.*\.webp$/.test(f)).length;
if (sheets < drawn) problems.push(`${sheets} pictures of bodies for ${drawn} figures`);
// Whoever only opens the title shouldn't wait for the fights.
for (const f of files.filter((f) => /^index-.*\.js$/.test(f))) if (code(f).includes('uBodyWay')) problems.push(`${f} brings the fight with the first page`);
for (const p of problems) console.log(`  ${p}`);
console.log(problems.length ? `FAIL website: ${problems.length} problems` : 'ok   website');
process.exitCode = problems.length ? 1 : 0;
