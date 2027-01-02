// Opens fights with every move a hero can have at once, in three windows: each button has to be whole and readable.
// Then points at every enemy, and what is said about the blow can't be under the potions or out of the window.
// `node tools/checks/deck.mjs [hero]`. Pictures go to .screens/deck-*.png
import { chromium } from 'playwright';
import { check, inParallel, openGame } from './browser.mjs';

const SIZES = [[1280, 720, 'es'], [1584, 861, 'en'], [1920, 1080, 'es']];
const CROWDS = [['duergar-ilyich'], ['bugbear', 'imp'], ['goblin', 'bone-stalker', 'skeleton'], ['goblin', 'goblin', 'kobold', 'kobold', 'skeleton']];
const HEROES = ['paladin', 'bard', 'wizard', 'druid', 'monk', 'fighter', 'barbarian', 'rogue', 'ranger'].filter((h) => !process.argv[2] || h === process.argv[2]);

await check('every move of the fight', async ({ url }) => {
  const problems = [];
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  await inParallel(HEROES.flatMap((cls) => SIZES.map((size) => [cls, ...size])), 3, async ([cls, width, height, lang]) => {
    const say = (p) => problems.push(`${cls} ${width}x${height}: ${p}`);
    const { page, errors, close } = await openGame(browser, url, { cls, level: 20, width, height, lang });
    await page.evaluate(async () => {
      const { useGameStore } = await import('/src/stores/gameStore.ts'), { useDelveStore } = await import('/src/stores/delveStore.ts');
      const c = useGameStore.getState().character;
      const gear = (itemId) => ({ itemId, level: 11 });
      useGameStore.getState().setCharacter({
        ...c, powerRelics: ['hunters-eye', 'bulwark-sigil', 'the-last-oath'],
        equipped: { ...c.equipped, offHand: gear('small-bell'), helm: gear('crown-of-bad-ideas'), armor: gear('fencers-coat'), boots: gear('early-bird') },
        inventory: ['potion-of-healing', 'potion-of-healing', 'potion-of-strength', 'potion-of-stone'].map((itemId) => ({ itemId })),
      });
      window.__screens.fight(1, ['duergar-ilyich', 'goblin'], 'boss', 'checks', false);
      const { combat, setCombat } = useGameStore.getState();
      useDelveStore.setState((s) => ({ delve: { ...s.delve, bonds: [{ who: 'captain', as: 'friend', chapter: 1 }] } }));
      // Something charged, for the bell, and a friend to call.
      setCombat({ ...combat, favours: ['captain'], combatants: combat.combatants.map((q) => (q.kind === 'monster' ? { ...q, instance: { ...q.instance, pendingTelegraph: q.instance.pendingTelegraph ?? { actionName: 'x', resolveOnRound: 2 } } } : q)) });
    });
    await page.waitForSelector('.fight-ready ~ .fight-side .fight-key:enabled', { timeout: 20000 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${process.env.SHOTS ?? '.screens'}/deck-${cls}-${width}.png` });
    const { count, fit, wrong } = await page.evaluate(() => {
      const keys = [...document.querySelectorAll('.fight-moves .fight-key')], wrong = [], { fit } = document.querySelector('.fight-side').dataset;
      const name = (e) => e.querySelector('b')?.textContent ?? e.className;
      const have = document.querySelector('.fight-have').getBoundingClientRect(), top = document.querySelector('.fight-top h1').getBoundingClientRect();
      if (have.top < top.bottom) wrong.push('what the hero has goes under the title');
      for (const k of keys) {
        const r = k.getBoundingClientRect();
        if (r.top < have.bottom - 1 || r.bottom > innerHeight + 1) wrong.push(`"${name(k)}" is cut off (${Math.round(r.top)} to ${Math.round(r.bottom)})`);
        // What a tight button leaves out ends in dots, and is in its note.
        for (const e of [k, ...k.querySelectorAll(fit > 0 ? 'b' : 'b, .fight-says')]) if (e.scrollHeight > e.clientHeight + 3 || e.scrollWidth > e.clientWidth + 1) wrong.push(`"${name(k)}": "${e.textContent.slice(0, 60)}" doesn't fit`);
      }
      return { count: keys.length, fit, wrong };
    });
    console.log(`  ${cls} ${width}x${height}: ${count} moves, tightness ${fit}`);
    for (const w of new Set(wrong)) say(w);
    for (const foes of CROWDS) {
      await page.evaluate(async (foes) => {
        const { useGameStore } = await import('/src/stores/gameStore.ts');
        window.__screens.fight(1, foes, 'combat', 'checks', false);
        // The ranger's first shot would leave one less to point at.
        const { combat, setCombat } = useGameStore.getState();
        setCombat({ ...combat, status: 'active', combatants: combat.combatants.map((q) => (q.kind === 'monster' ? { ...q, instance: { ...q.instance, hp: { max: 900, current: 900, temp: 0 } } } : q)) });
      }, foes);
      await page.waitForFunction((n) => document.querySelectorAll('.fight-body').length === n && !document.querySelector('.fight-key[data-tutorial="attack"]')?.disabled, foes.length, { timeout: 20000 });
      let told = 0;
      for (let i = 0; i < foes.length; i++) {
        const at = await page.evaluate((i) => { const r = document.querySelectorAll('.fight-body')[i].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, i);
        await page.mouse.move(700, 120);
        await page.waitForSelector('.fight-odds', { state: 'detached', timeout: 3000 });
        await page.mouse.move(...at);
        // Somebody in the front may stand before the middle of this one.
        if (!(await page.waitForSelector('.fight-odds', { timeout: 1500 }).catch(() => null))) continue;
        told++;
        const under = await page.evaluate(() => {
          const r = document.querySelector('.fight-odds').getBoundingClientRect(), out = [];
          if (r.top < 0 || r.bottom > innerHeight || r.right > innerWidth) out.push('leaves the window');
          for (const e of document.querySelectorAll('.fight-potion, .fight-end')) { const q = e.getBoundingClientRect(); if (r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom) { out.push('is under the buttons'); break; } }
          return out;
        });
        if (under.length || process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS ?? '.screens'}/note-${cls}-${width}-${foes.length}-${i}.png` });
        for (const u of under) say(`the note of enemy ${i + 1} of ${foes.length} ${u}`);
      }
      if (!told) say(`pointing at ${foes.join(', ')} says nothing`);
    }
    for (const e of errors) say(e);
    await close();
  });
  await browser.close();
  return problems;
});
