// Photographs every screen in English and Spanish and compares it with the approved set.
// `npm run check:look` compares, `npm run check:look -- approve` makes today's pictures the approved ones.
// Whoever breathes on the new stage is left out: `sight.mjs` looks at them.
// The approved set lives beside the main checkout, so every worktree shares it and the repo stays small.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { check, inParallel, openGame, show } from './browser.mjs';

const common = resolve(execFileSync('git', ['rev-parse', '--git-common-dir'], { encoding: 'utf8' }).trim());
const APPROVED = join(dirname(common), '.approved-screens');
const NOW = resolve('.screens');
const approve = process.argv.includes('approve');
const asked = process.argv.slice(2).filter((a) => a !== 'approve' && !a.includes('='));
const option = (name, other) => process.argv.find((a) => a.startsWith(`${name}=`))?.split('=')[1] ?? other;
const [width, height] = option('size', '1920x950').split('x').map(Number);
const ratio = Number(option('scale', 1));
const usual = width === 1920 && height === 950 && ratio === 1;

/** Share of the picture that changed, in percent. */
const difference = (page, a, b) =>
  page.evaluate(async (pair) => {
    const [x, y] = await Promise.all(pair.map(async (src) => {
      const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${src}`)).blob());
      const ctx = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d');
      ctx.drawImage(bmp, 0, 0);
      return ctx.getImageData(0, 0, bmp.width, bmp.height);
    }));
    if (x.data.length !== y.data.length) return 100;
    let changed = 0;
    for (let i = 0; i < x.data.length; i += 4) if (Math.abs(x.data[i] - y.data[i]) + Math.abs(x.data[i + 1] - y.data[i + 1]) + Math.abs(x.data[i + 2] - y.data[i + 2]) > 36) changed++;
    return (changed / (x.data.length / 4)) * 100;
  }, [a.toString('base64'), b.toString('base64')]);

await check('same look', async ({ browser, url }) => {
  const problems = [];
  for (const dir of [APPROVED, NOW]) mkdirSync(dir, { recursive: true });
  const { page: first, close: done } = await openGame(browser, url);
  const names = asked.length ? asked : await first.evaluate(() => window.__screens.SCREENS);
  const jobs = ['en', 'es'].flatMap((lang) => [0, 1, 2].map((k) => ({ lang, names: names.filter((_, i) => i % 3 === k) })));
  await inParallel(jobs.filter((j) => j.names.length), 6, async ({ lang, names }) => {
    const { page, errors, close } = await openGame(browser, url, { width, height, ratio, lang });
    for (const name of names) {
      await show(page, name);
      const shot = await page.screenshot({ animations: 'disabled', style: '.figure-view, .scene-stage { visibility: hidden }' });
      const file = `${name}-${lang}.png`;
      writeFileSync(join(NOW, file), shot);
      if (!usual) continue;
      if (approve) writeFileSync(join(APPROVED, file), shot);
      else if (!existsSync(join(APPROVED, file))) problems.push(`${file} was never approved`);
      else {
        const changed = await difference(page, readFileSync(join(APPROVED, file)), shot);
        if (changed > 0.4) problems.push(`${file} changed by ${changed.toFixed(1)}%`);
      }
    }
    for (const e of errors) problems.push(`${lang}: ${e}`);
    await close();
  });
  await done();
  console.log(`  pictures in ${NOW}${approve ? `, approved in ${APPROVED}` : ''}`);
  return problems.sort();
});
