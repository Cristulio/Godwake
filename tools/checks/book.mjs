// Opens the fullest spell book a wizard can have, in the smallest and the usual window: every name and every slot mark has to fit.
// `node tools/checks/book.mjs`. Pictures go to .screens/book-*.png
import { chromium } from 'playwright';
import { check, inParallel, openGame } from './browser.mjs';

const SIZES = [[1584, 861, 'en'], [1280, 720, 'es']];

await check('the full spell book', async ({ url }) => {
  const problems = [];
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  await inParallel(SIZES, 2, async ([width, height, lang]) => {
    const say = (p) => problems.push(`${width}x${height} ${lang}: ${p}`);
    const { page, errors, close } = await openGame(browser, url, { cls: 'wizard', level: 17, width, height, lang });
    const known = await page.evaluate(async () => {
      const { useGameStore } = await import('/src/stores/gameStore.ts');
      const { availableWizardSpellsForLearn } = await import('/src/engine/character/leveling.ts');
      let c = useGameStore.getState().character;
      for (let tier = 2; tier <= 9; tier++) {
        // The longest names are the ones that break a button.
        const [longest] = availableWizardSpellsForLearn(c, tier).sort((a, b) => b.name.length - a.name.length);
        if (longest) c = { ...c, resources: { ...c.resources, knownSpells: [...c.resources.knownSpells, longest.id] } };
      }
      useGameStore.getState().setCharacter(c);
      window.__screens.fight(1, ['duergar-ilyich'], 'boss', 'checks', false);
      return c.resources.knownSpells.length;
    });
    await page.waitForSelector('.fight-ready ~ .fight-side .fight-key:enabled', { timeout: 20000 });
    await page.keyboard.press('2');
    await page.waitForSelector('.fight-book', { timeout: 5000 }).catch(() => say('the book never opened'));
    await page.waitForTimeout(500);
    await page.screenshot({ path: `.screens/book-${width}.png` });
    const { keys, tight } = await page.evaluate(() => ({
      keys: document.querySelectorAll('.fight-book .fight-key kbd').length,
      tight: [...document.querySelectorAll('.fight-key, .fight-key > *')].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 4).map((e) => e.textContent),
    }));
    if (keys !== known) say(`${known} spells but ${keys} keys`);
    for (const t of tight) say(`"${t}" doesn't fit`);
    for (const e of errors) say(e);
    await close();
  });
  await browser.close();
  return problems;
});
