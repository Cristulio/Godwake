// Plays real fights to the end, with every hero and every enemy: `node tools/checks/fights.mjs [chapters, like 2-5 or 13]`
// Fails if somebody has no body, a fight falls back to the old screen, anything breaks, or a fight never ends. Pictures go to .screens/fights-*.png
import { chromium } from 'playwright';
import { check, inParallel, openGame } from './browser.mjs';
import { CASTS } from './casts.mjs';

const HEROES = ['fighter', 'barbarian', 'paladin', 'rogue', 'ranger', 'wizard', 'druid', 'monk', 'bard'];
const [from, to = from] = (process.argv[2] ?? '1-14').split('-').map(Number);
const FIGHTS = Object.entries(CASTS).filter(([ch]) => ch >= from && ch <= to).flatMap(([ch, kinds]) => Object.entries(kinds).flatMap(([kind, casts]) => casts.map((foes) => [Number(ch), kind, foes])));
const PLAYED = HEROES.map((cls, i) => [cls, FIGHTS.filter((_, n) => n % HEROES.length === i)]).filter(([, fights]) => fights.length);

await check('real fights', async ({ url }) => {
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const problems = [];
  await inParallel(PLAYED, 5, async ([cls, fights]) => {
    const { page, errors, close } = await openGame(browser, url, { cls, level: 10, width: 1584, height: 861 });
    for (const [chapter, kind, foes] of fights) {
      const name = `${cls} against ${foes.join(', ')}`;
      try {
        await page.evaluate(async ([chapter, kind, foes]) => {
          const { useSettingsStore } = await import('/src/stores/settingsStore.ts');
          window.__screens.fight(chapter, foes, kind, foes.join(), true);
          useSettingsStore.setState({ speedMultiplier: 4 });
          // Long enough for everybody to act, short enough to wait for. Whoever is called for help comes as weak as the rest.
          const { useGameStore } = await import('/src/stores/gameStore.ts'), met = new Set();
          const weaken = () => {
            const { combat, setCombat } = useGameStore.getState(), fresh = combat?.combatants.filter((c) => c.kind === 'monster' && !met.has(c.id)) ?? [];
            // Some heal faster than a hero in starting gear hurts them.
            const late = combat?.round > 8 && combat.combatants.some((c) => c.kind === 'monster' && c.instance.hp.current > 2);
            if (!fresh.length && !late) return;
            fresh.forEach((c) => met.add(c.id));
            setCombat({ ...combat, combatants: combat.combatants.map((c) => (fresh.includes(c) || (late && c.kind === 'monster') ? { ...c, instance: { ...c.instance, hp: { ...c.instance.hp, current: Math.min(c.instance.hp.current, late ? 2 : 16, Math.ceil(c.instance.hp.max / 2)) } } } : c)) });
          };
          weaken();
          clearInterval(window.__weaken);
          window.__weaken = setInterval(weaken, 300);
          window.__fighting = () => useGameStore.getState().combat !== null;
        }, [chapter, kind, foes]);
        await page.waitForSelector('.fight-ready', { timeout: 20000 });
        await page.waitForTimeout(1200);
        await page.screenshot({ path: `.screens/fights-${chapter}-${foes[0]}.png` });
        // A won fight leaves by itself.
        await page.waitForFunction(() => window.__fighting() === false, null, { timeout: 90000, polling: 200 });
        await page.waitForTimeout(200);
      } catch (e) {
        await page.screenshot({ path: `.screens/fights-FAIL-${chapter}-${foes[0]}.png` });
        problems.push(`${name}: ${e.message.split('\n')[0]}`);
      }
    }
    problems.push(...errors.map((e) => `${cls}: ${e}`));
    await close();
  });
  await browser.close();
  return problems;
});
