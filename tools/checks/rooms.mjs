// Opens a real fight in the rooms of any chapter, with its own cast, and photographs it: `node tools/checks/rooms.mjs [2-combat,5-boss | 2-6] [width]x[height]`
// Fails if a room is missing, somebody is hard to see, or anything breaks. Pictures go to .screens/room-*.png
import { chromium } from 'playwright';
import { check, inParallel, openGame } from './browser.mjs';
import { CASTS } from './casts.mjs';

const KINDS = ['combat', 'elite', 'boss'];
const [which = '1-14', size = '1920x1080'] = process.argv.slice(2), [width, height] = size.split('x').map(Number);
const ROOMS = which.split(',').flatMap((part) => {
  const [from, to] = part.split('-');
  return KINDS.includes(to) ? [[Number(from), to]] : Array.from({ length: Number(to ?? from) - Number(from) + 1 }, (_, i) => Number(from) + i).flatMap((ch) => KINDS.map((kind) => [ch, kind]));
});
/** A little under the bar of `sight.mjs`, which looks at chapter 1 more closely. */
const ENOUGH = 0.65;

await check('the rooms', async ({ url }) => {
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const problems = [];
  await inParallel(ROOMS, 2, async ([chapter, kind]) => {
    const cast = CASTS[chapter][kind][0], room = `ch${chapter}-${kind}`, { page, errors, close } = await openGame(browser, url, { cls: 'fighter', level: 3, width, height });
    await page.evaluate(([chapter, foes, kind]) => window.__screens.fight(chapter, foes, kind, 'checks', false), [chapter, cast, kind]);
    await page.waitForSelector('.fight-ready', { timeout: 20000 }).catch(() => problems.push(`${room}: the fight never opened on the stage`));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `.screens/room-${room}.png` });
    const seen = await page.evaluate(async ([room, foes, chapter]) => {
      const { booth, outline } = await import('/tools/checks/booth.ts'), { roomPlan } = await import('/src/components/fight/rooms.ts');
      if (!roomPlan(room)) return null;
      const b = await booth({ room, hero: 'fighter', foes, chapter });
      const shares = [...b.director.actors.keys()].map((id) => {
        let share = 0;
        for (let i = 0; i < 4; i++) { share += outline(b, id) / 4; b.tick(230); }
        return share;
      });
      b.painter.dispose();
      return shares;
    }, [room, cast, chapter]);
    if (!seen) problems.push(`${room}: it has no picture of its own`);
    else {
      console.log(`  ${room}: ${['fighter', ...cast].map((who, i) => `${who} ${Math.round(seen[i] * 100)}%`).join(', ')}`);
      seen.forEach((share, i) => share < ENOUGH && problems.push(`${room}: only ${Math.round(share * 100)}% of the outline of ${['the hero', ...cast][i]} stands out`));
    }
    problems.push(...errors.map((e) => `${room}: ${e}`));
    await close();
  });
  await browser.close();
  return problems;
});
