// A picture of any cast in any room, and how well each one stands out: `node tools/checks/lineup.mjs <room> <hero:foe,foe,foe> ...` writes .screens/line-<n>.png
// `strike` as the last word catches the first enemy in the middle of its blow.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { check } from './browser.mjs';

const args = process.argv.slice(2), strike = args.at(-1) === 'strike' && args.pop(), [room, ...casts] = args;

await check('line-up', async ({ url }) => {
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), page = await browser.newPage(), problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  await page.route(/cloudflareinsights/, (r) => r.abort());
  await page.goto(url);
  mkdirSync('.screens', { recursive: true });
  for (const [n, cast] of casts.entries()) {
    const [hero, foes] = cast.split(':');
    const { picture, shares } = await page.evaluate(async ({ room, hero, foes, strike }) => {
      const { booth, outline } = await import('/tools/checks/booth.ts'), b = await booth({ room, hero, foes });
      const shares = foes.map((_, i) => { let s = 0; for (let k = 0; k < 4; k++) { s += outline(b, `foe${i}`) / 4; b.tick(230); } return Math.round(s * 100); });
      if (strike) { b.director.swing('foe0', 'player', 460); b.tick(430); }
      const picture = b.still(2);
      b.painter.dispose();
      return { picture, shares };
    }, { room, hero, foes: foes.split(','), strike: !!strike });
    writeFileSync(`.screens/line-${n}.png`, Buffer.from(picture, 'base64'));
    console.log(`  ${n}: ${foes.split(',').map((f, i) => `${f} ${shares[i]}%`).join(', ')}`);
  }
  await browser.close();
  return problems;
});
