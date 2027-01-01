// Stands everyone in every place of every room, and fails if somebody is too hard to see: `node tools/checks/sight.mjs`
// Pictures of the ones that fail go to .screens/sight-*.png
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { check, inParallel } from './browser.mjs';

/** Share of the outline that must stand out, on average. The dog in the dark corner had 84%; a fifth darker, 65%, and that was too dark. */
const ENOUGH = 0.7;
const KNIGHT = ['main-longsword', 'cape-red'];
const CASES = [
  ...['goblin', 'skeleton', 'plaguebound-cur'].map((foe) => ({ room: 'ch1-combat', hero: 'fighter', foes: [foe, foe, foe] })),
  { room: 'ch1-combat', hero: 'ranger', foes: ['goblin', 'skeleton', 'plaguebound-cur'] }, { room: 'ch1-combat', hero: 'wizard', foes: ['goblin'] },
  ...['fighter', 'ranger', 'wizard'].map((hero) => ({ room: 'ch1-boss', hero, foes: ['duergar-ilyich'] })),
  // Whoever has no pictures yet is left out, and the last line of the check says so.
  ...['kobold', 'goblin-warden', 'hobgoblin', 'hobgoblin-drillmaster', 'animated-armor', 'cell-wight', 'gallows-wight', 'bugbear', 'bugbear-headsman', 'ghoul', 'famished-ghast', 'imp', 'imp-needler', 'dust-mephit', 'dust-mephit-elder', 'bone-stalker', 'stirge'].map((foe) => ({ room: 'ch1-combat', hero: 'fighter', foes: [foe, foe, foe] })),
  ...['barbarian', 'rogue', 'paladin', 'monk', 'druid', 'bard'].flatMap((hero) => [['ch1-combat', 'skeleton'], ['ch1-boss', 'duergar-ilyich']].map(([room, foe]) => ({ room, hero, foes: [foe] }))),
  ...['body-leather', 'body-plate', 'body-widow'].flatMap((body) => [['ch1-combat', 'skeleton'], ['ch1-boss', 'duergar-ilyich']].map(([room, foe]) => ({ room, hero: 'fighter', pieces: [body, ...KNIGHT], foes: [foe] }))),
];

await check('everyone can be seen', async ({ url }) => {
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const problems = [], all = [];
  const share = 4;
  await inParallel(Array.from({ length: share }, (_, k) => CASES.filter((_, i) => i % share === k)), share, async (cases) => {
  const page = await browser.newPage();
  page.on('pageerror', (e) => problems.push(e.message));
  await page.route(/cloudflareinsights/, (r) => r.abort());
  await page.goto(url, { timeout: 90000 });
  for (const setup of cases) {
    const found = await page.evaluate(async (setup) => {
      const { booth, outline } = await import('/tools/checks/booth.ts');
      const b = await booth(setup), out = [];
      // One instant says little: a breath moves it three points. So it's the middle of four.
      const look = (id, how, apart) => {
        let share = 0;
        for (let i = 0; i < 4; i++) { share += outline(b, id) / 4; b.tick(apart); }
        out.push({ id, how, share, picture: b.still(2) });
      };
      const ids = [...b.director.actors.keys()];
      for (const id of ids) {
        look(id, 'standing', 230);
        if (id === 'player') continue;
        b.director.heed(id, null);
        b.tick(320);
        look(id, 'pointed at', 230);
        b.director.heed(null, null);
        b.tick(320);
      }
      // The dark side of the room, where the blow lands.
      const last = ids.at(-1);
      b.director.swing('player', last, 460);
      b.tick(420);
      look('player', 'striking', 64);
      b.tick(1400);
      b.director.swing(last, 'player', 460);
      b.tick(420);
      look(last, 'striking', 64);
      b.painter.dispose();
      return out;
    }, setup);
    for (const f of found) {
      const who = f.id === 'player' ? `${setup.hero}${setup.pieces ? ` in ${setup.pieces[0]}` : ''}` : `${setup.foes[Number(f.id.slice(3))]} in place ${Number(f.id.slice(3)) + 1}`;
      all.push({ ...f, name: `${setup.room}, ${who}, ${f.how}` });
    }
  }
  });
  await browser.close();
  all.sort((a, b) => a.share - b.share);
  all.slice(0, process.argv[2] === 'show' ? 12 : all.filter((f) => f.share < ENOUGH).length).forEach((f, i) => { writeFileSync(`.screens/sight-${i}.png`, Buffer.from(f.picture, 'base64')); console.log(`  ${i}: ${f.name} ${Math.round(f.share * 100)}%`); });
  if (process.argv[2] === 'show') for (const f of all) console.log(`    ${Math.round(f.share * 100)}% ${f.name}`);
  for (const f of all.filter((f) => f.share < ENOUGH)) problems.push(`${f.name}: only ${Math.round(f.share * 100)}% of the outline stands out`);
  console.log(`  ${all.length} poses looked at, the hardest at ${Math.round(all[0].share * 100)}%: ${all[0].name}`);
  return problems;
});
