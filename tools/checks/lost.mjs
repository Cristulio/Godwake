// Takes the graphics card away from the screens that draw somebody, as Windows does when its driver starts again, and from a fight.
// Fails if the game stops, if the hero is gone, if the stage doesn't come back the first time, or if the fight can't go on without it.
import { chromium } from 'playwright';
import { check, openGame, show } from './browser.mjs';

await check('a lost card', async ({ url }) => {
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const problems = [];
  const { page, errors, close } = await openGame(browser, url);
  const lose = () => page.evaluate(() => document.querySelector('.scene-stage canvas').getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext());
  const drawn = () => page.waitForSelector('.scene-stage[data-ready] canvas', { timeout: 8000 }).then(() => true, () => false);
  for (const name of ['camp', 'shop', 'town', 'levelup']) {
    await show(page, name);
    if (!(await drawn())) { problems.push(`${name}: nobody came to the stage`); continue; }
    await lose();
    await page.waitForFunction(() => !document.querySelector('.scene-stage[data-ready]'), null, { timeout: 3000 }).catch(() => problems.push(`${name}: it went on as if nothing had happened`));
    if (!(await drawn())) { problems.push(`${name}: the stage never came back`); continue; }
    await lose();
    await page.waitForSelector('.scene-stage canvas', { state: 'detached', timeout: 3000 }).catch(() => problems.push(`${name}: it tries again and again`));
    const left = await page.evaluate(() => {
      const still = document.querySelector('.scene-standin img');
      return { hero: !!still && getComputedStyle(still).opacity !== '0' && still.naturalWidth > 0, place: !!document.querySelector('.scene-plate > img')?.naturalWidth };
    });
    if (!left.hero) problems.push(`${name}: the hero is gone`);
    if (!left.place) problems.push(`${name}: the place is gone`);
  }
  // The buttons still have to answer.
  await show(page, 'camp');
  await page.keyboard.press('1');
  await page.waitForFunction(() => document.querySelector('.open-on > .btn-main'), null, { timeout: 3000 }).catch(() => problems.push('camp: nothing can be chosen after that'));
  // In the middle of a fight, with no way to get the card back: it goes on as an old one.
  await page.evaluate(() => window.__screens.fight(1, ['goblin', 'skeleton'], 'combat', 'checks', false));
  await page.waitForSelector('.fight-ready', { timeout: 20000 }).catch(() => problems.push('fight: it never opened on the stage'));
  await page.evaluate(() => {
    const canvas = document.querySelector('.fight-stage canvas'), card = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
    HTMLCanvasElement.prototype.getContext = () => null;
    card.loseContext();
  });
  await page.waitForSelector('.combat-stage', { timeout: 8000 }).catch(() => problems.push('fight: it ended with the card'));
  problems.push(...errors);
  await close();
  await browser.close();
  return problems;
});
