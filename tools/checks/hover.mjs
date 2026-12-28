// Drags, right-clicks and sweeps the mouse the way a restless hand does: nothing may get selected or start switching.
// Points at everything that has a note. Fails if the note covers something you could choose, doesn't fit, or never opens.
// Then points at enemies, attacks them, and fails if what happened isn't what was promised.
import { check, inParallel, openGame, show } from './browser.mjs';

const WINDOWS = [[1280, 720, 1], [1280, 800, 1], [1920, 950, 1], [1536, 816, 1.25]];
const SCREENS = ['fight', 'crowd', 'boss', 'map', 'rest', 'shrine', 'shop', 'camp', 'event', 'pack', 'levelup', 'spoils', 'grove', 'town'];

const spots = () => {
  const seen = [];
  document.querySelectorAll('.tip-anchor').forEach((e, i) => {
    const target = e.getBoundingClientRect().width ? e : e.firstElementChild;
    target?.scrollIntoView({ block: 'nearest' });
    const box = target?.getBoundingClientRect();
    if (!box?.width || box.top < 0 || box.bottom > innerHeight) return;
    const at = [box.left + Math.min(box.width / 2, 60), box.top + Math.min(box.height / 2, 20)];
    const top = document.elementFromPoint(...at);
    if (top && e.contains(top)) seen.push({ i, name: (e.getAttribute('aria-label') ?? e.textContent).trim().replace(/\s+/g, ' ').slice(0, 40) });
  });
  return seen;
};

const place = (i) => {
  const e = document.querySelectorAll('.tip-anchor')[i];
  const target = e.getBoundingClientRect().width ? e : e.firstElementChild;
  target.scrollIntoView({ block: 'nearest' });
  const box = target.getBoundingClientRect();
  return [box.left + Math.min(box.width / 2, 60), box.top + Math.min(box.height / 2, 20)];
};

/** What the open note covers, and whether its words fit. */
const judge = (i) => {
  const anchor = document.querySelectorAll('.tip-anchor')[i];
  const note = document.querySelector('.tip, .tip-docked, .foe-note');
  if (!note) return ['no note'];
  const out = [];
  const box = note.getBoundingClientRect();
  if (note.scrollHeight > note.clientHeight + 1) out.push(`${note.scrollHeight - note.clientHeight}px of text don't fit`);
  if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight) out.push('the note leaves the window');
  for (const e of document.querySelectorAll('button:not(.place), .card, .tip-anchor, .place-sign, .cast-body, .cast-plate')) {
    if (e.contains(anchor) || anchor.contains(e) || note.contains(e)) continue;
    const r = e.getBoundingClientRect();
    const scroller = e.closest('.split-body');
    const view = scroller?.getBoundingClientRect() ?? { top: 0, bottom: innerHeight };
    const w = Math.min(box.right, r.right) - Math.max(box.left, r.left);
    const h = Math.min(box.bottom, r.bottom, view.bottom) - Math.max(box.top, r.top, view.top);
    if (r.width && w > 2 && h > 2) { out.push(`covers "${e.textContent.trim().slice(0, 25)}"`); break; }
  }
  return out;
};

await check('notes and promises', async ({ browser, url }) => {
  const problems = [];
  let notes = 0, blows = 0;

  const point = async ({ size: [width, height, ratio], lang, screens }) => {
    const { page, errors, close } = await openGame(browser, url, { width, height, ratio, lang, cls: 'fighter', level: 9 });
    for (const name of screens) {
      await show(page, name);
      const where = `${width}x${height} ${lang}, ${name}`;
      const native = await page.evaluate(() => [...document.querySelectorAll('.app [title]')].map((e) => e.getAttribute('title')));
      if (native.length) problems.push(`${where}: still uses the browser's own note for "${native[0]}"`);
      for (const { i, name: what } of await page.evaluate(spots)) {
        await page.mouse.move(2, height - 2);
        await page.mouse.move(...(await page.evaluate(place, i)));
        const opened = await page.waitForSelector('.tip, .tip-docked, .foe-note', { timeout: name === 'shop' ? 900 : 3000 }).catch(() => null);
        if (!opened && ['shop'].includes(name)) continue; // nothing worn there, nothing to compare
        notes++;
        for (const p of await page.evaluate(judge, i)) problems.push(`${where}: "${what}" ${p}`);
      }
    }
    for (const e of errors) problems.push(`${lang}: ${e}`);
    await close();
  };

  const strike = async (cls) => {
    const { page, errors, close } = await openGame(browser, url, { cls, level: 5 });
    for (const [k, foe] of ['goblin', 'skeleton', 'drow-warrior', 'shadow', 'goblin', 'skeleton', 'drow-warrior', 'shadow'].entries()) {
      await page.mouse.move(2, 940);
      await show(page, 'title');
      await page.evaluate(([foe, k]) => window.__screens.fight(1, [foe], 'combat', `hover${k}`), [foe, k]);
      await page.waitForSelector('.foe-slot .cast-body');
      await page.waitForTimeout(500);
      const body = await page.locator('.foe-slot .cast-body').boundingBox();
      await page.mouse.move(body.x + body.width / 2, body.y + body.height / 2);
      const seen = await page.waitForSelector('.foe-note [data-damage]', { timeout: 2000 }).catch(() => null);
      if (!seen) { problems.push(`${cls}: no promise when pointing at a ${foe}`); continue; }
      const promise = await page.evaluate(() => ({ text: document.querySelector('.foe-note').innerText.replace(/\n+/g, ' | '), range: document.querySelector('[data-damage]').dataset.damage.split('-').map(Number), bar: !!document.querySelector('.cast-hp-sure') }));
      if (!promise.bar) problems.push(`${cls}: the health bar of the ${foe} shows nothing`);
      const real = await page.evaluate(async () => {
        const { useGameStore } = await import('/src/stores/gameStore.ts');
        const hp = () => useGameStore.getState().combat.combatants.find((c) => c.kind === 'monster').instance.hp.current;
        const before = hp();
        document.querySelector('.move-attack').click();
        await new Promise((r) => setTimeout(r, 50));
        const { lastAttack, attackEvents } = useGameStore.getState().combat;
        return { lost: before - hp(), before, hit: (attackEvents?.length > 1 ? attackEvents[0] : lastAttack).hit, crit: lastAttack.crit || attackEvents?.some((e) => e.crit) };
      });
      blows++;
      const [low, high] = promise.range;
      if (real.hit && !real.crit && (real.lost < Math.min(low, real.before) || real.lost > high)) problems.push(`${cls}: promised ${low} to ${high} on a ${foe}, did ${real.lost} (${promise.text})`);
    }
    for (const e of errors) problems.push(`${cls}: ${e}`);
    await close();
  };

  /** An enemy reached by key or finger must not stay lit once the blow is struck. */
  const letGo = async () => {
    const keys = await openGame(browser, url, { cls: 'fighter' });
    await keys.page.evaluate(() => window.__screens.fight(1, ['skeleton'], 'combat', 'keys'));
    await keys.page.waitForSelector('.move-attack:not(:disabled)');
    for (let i = 0; i < 40 && !(await keys.page.evaluate(() => document.activeElement?.matches('.move-attack'))); i++) await keys.page.keyboard.press('Tab');
    if (!(await keys.page.waitForSelector('.foe-note [data-damage]', { timeout: 2000 }).catch(() => null))) problems.push('keyboard: reaching Attack shows no promise');
    await keys.page.keyboard.press('Enter');
    await keys.page.waitForTimeout(500);
    if (await keys.page.$('.foe-note, .cast-aimed')) problems.push('keyboard: the enemy stays lit after the attack');
    await keys.close();

    const finger = await openGame(browser, url, { cls: 'fighter', width: 1280, height: 800, touch: true });
    await finger.page.evaluate(() => window.__screens.fight(1, ['skeleton', 'goblin'], 'combat', 'touch'));
    await finger.page.waitForSelector('.move-attack:not(:disabled)');
    await finger.page.tap('.move-attack');
    await finger.page.waitForSelector('.cast-selectable .cast-body');
    const foe = await finger.page.locator('.cast-selectable .cast-body').first().boundingBox();
    await finger.page.touchscreen.tap(foe.x + foe.width / 2, foe.y + foe.height / 2);
    await finger.page.waitForTimeout(500);
    if (await finger.page.$('.foe-note, .cast-aimed')) problems.push('touch: the enemy stays lit after the attack');
    await finger.close();
  };

  /** Crossing the screen changes nothing; stopping does. And it never feels like a web page. */
  const restless = async () => {
    const { page, errors, close } = await openGame(browser, url, { cls: 'fighter', level: 9 });
    for (const name of await page.evaluate(() => window.__screens.SCREENS)) {
      await show(page, name);
      const web = await page.evaluate(() => {
        const odd = [...document.querySelectorAll('.app *')].find((e) => e.getClientRects().length && !/^url\(|^text$/.test(getComputedStyle(e).cursor));
        return odd ? `${getComputedStyle(odd).cursor} over ${odd.tagName.toLowerCase()}.${odd.getAttribute('class') ?? ''}` : null;
      });
      if (web) problems.push(`${name}: the browser's own pointer, ${web}`);
      if (['title', 'intro', 'rebirth', 'ending'].includes(name)) continue; // a press moves these on
      await page.mouse.move(12, 300);
      await page.mouse.down();
      await page.mouse.move(1880, 700, { steps: 12 });
      const picked = await page.evaluate(() => getSelection().toString().trim());
      await page.mouse.up();
      if (picked) problems.push(`${name}: dragging selects "${picked.slice(0, 40)}"`);
      const menu = await page.evaluate(() => document.querySelector('.app').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
      if (menu) problems.push(`${name}: the right button opens the browser's menu`);
    }
    const sweep = async (name, selector, watched) => {
      await show(page, name);
      const spots = [];
      for (const e of await page.locator(selector).all()) spots.push(await e.boundingBox());
      await page.evaluate((s) => {
        window.__changes = 0;
        new MutationObserver((all) => (window.__changes += all.length)).observe(document.querySelector(s), { childList: true, subtree: true });
      }, watched);
      for (const b of spots.slice(0, 8)) {
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
        await page.waitForTimeout(60);
      }
      const passing = await page.evaluate(() => window.__changes);
      if (passing) problems.push(`${name}: ${passing} changes while the mouse was only passing`);
      await page.waitForTimeout(1500);
      if (!(await page.evaluate(() => window.__changes))) problems.push(`${name}: nothing happens when the mouse stops`);
    };
    await sweep('map', '.bm-node', '.split-view');
    await sweep('fight', '.actions .tip-anchor', '.combat-side');
    for (const e of errors) problems.push(`restless: ${e}`);
    await close();
  };

  const jobs = WINDOWS.flatMap((size, k) => [0, 1, 2].map((part) => () => point({ size, lang: k % 2 ? 'es' : 'en', screens: SCREENS.filter((_, i) => i % 3 === part) })));
  // An enlarged page: the browser measures in the window's units, the game in its own.
  const large = [['town', 'fight'], ['shop', 'spoils'], ['map', 'pack']].map((screens) => () => point({ size: [3440, 1440, 1], lang: 'en', screens }));
  if (process.argv[2] === 'large') jobs.length = 0;
  jobs.push(...large);
  if (process.argv[2] !== 'large') jobs.push(restless, letGo, ...['fighter', 'wizard', 'rogue', 'monk'].map((cls) => () => strike(cls)));
  await inParallel(process.argv[2] === 'blows' ? jobs.slice(-6) : jobs, 8, (job) => job());
  console.log(`  ${notes} notes read, ${blows} blows compared with their promise`);
  return [...new Set(problems)].sort();
});
