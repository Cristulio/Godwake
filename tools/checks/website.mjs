// The website must not carry what is only in the Windows version yet. Run after `npm run build`.
import { readdirSync, readFileSync } from 'node:fs';

const files = readdirSync('dist/assets');
const strays = files.filter((f) => /^(Trial|FightScreen)-|\.way-|\.what-|^figure/.test(f) || (f.endsWith('.js') && readFileSync(`dist/assets/${f}`, 'utf8').includes('uBodyWay')));
for (const f of strays.slice(0, 5)) console.log(`  ${f}`);
console.log(`${strays.length ? `FAIL website: ${strays.length} files of the new fights` : 'ok   website'}`);
process.exitCode = strays.length ? 1 : 0;
