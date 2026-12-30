// Plays real fights of the drawn chapters to the end, with every hero and every enemy: `node tools/checks/fights.mjs [hero]`
// Fails if somebody has no body, a fight falls back to the old screen, anything breaks, or a fight never ends. Pictures go to .screens/fights-*.png
import { chromium } from 'playwright';
import { check, inParallel, openGame } from './browser.mjs';

const HEROES = ['fighter', 'barbarian', 'paladin', 'rogue', 'ranger', 'wizard', 'druid', 'monk', 'bard'].filter((h) => !process.argv[2] || h === process.argv[2]);
/** Every enemy of the chapter once, in groups the game could make. */
const FIGHTS = [
  ['combat', ['kobold', 'goblin-warden', 'hobgoblin']], ['elite', ['hobgoblin-drillmaster', 'animated-armor']], ['combat', ['cell-wight', 'gallows-wight', 'ghoul']],
  ['elite', ['bugbear-headsman', 'famished-ghast']], ['combat', ['bugbear', 'imp', 'imp-needler']], ['combat', ['dust-mephit', 'dust-mephit-elder', 'stirge']],
  ['combat', ['bone-stalker', 'plaguebound-cur', 'skeleton']], ['boss', ['duergar-ilyich']], ['combat', ['goblin', 'goblin', 'kobold', 'kobold']],
];

await check('real fights', async ({ url }) => {
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const problems = [];
  await inParallel(HEROES.map((cls, i) => [cls, [FIGHTS[i % FIGHTS.length], FIGHTS[(i + 4) % FIGHTS.length]]]), 7, async ([cls, fights]) => {
    const { page, errors, close } = await openGame(browser, url, { cls, level: 3, width: 1584, height: 861 });
    for (const [kind, foes] of fights) {
      const name = `${cls} against ${foes.join(', ')}`;
      try {
        await page.evaluate(async ([kind, foes]) => {
          const { useSettingsStore } = await import('/src/stores/settingsStore.ts');
          window.__screens.fight(1, foes, kind, foes.join(), true);
          useSettingsStore.setState({ speedMultiplier: 4 });
          // Half their HP: long enough for everybody to act, short enough to wait for.
          const { useGameStore } = await import('/src/stores/gameStore.ts'), { combat, setCombat } = useGameStore.getState();
          window.__fighting = () => useGameStore.getState().combat !== null;
          setCombat({ ...combat, combatants: combat.combatants.map((c) => (c.kind === 'monster' ? { ...c, instance: { ...c.instance, hp: { ...c.instance.hp, current: Math.ceil(c.instance.hp.max / 2) } } } : c)) });
        }, [kind, foes]);
        await page.waitForSelector('.fight-ready', { timeout: 20000 });
        await page.waitForTimeout(1200);
        await page.screenshot({ path: `.screens/fights-${cls}-${foes[0]}.png` });
        // A won fight leaves by itself.
        await page.waitForFunction(() => window.__fighting() === false, null, { timeout: 60000, polling: 200 });
        await page.waitForTimeout(200);
      } catch (e) {
        await page.screenshot({ path: `.screens/fights-FAIL-${cls}-${foes[0]}.png` });
        problems.push(`${name}: ${e.message.split('\n')[0]}`);
      }
    }
    problems.push(...errors.map((e) => `${cls}: ${e}`));
    await close();
  });
  await browser.close();
  return problems;
});
