// Watches fights frame by frame, and walks the screens on an ordinary connection.
// Fails if a figure shows a pose that doesn't exist, blinks, jumps or gets rebuilt, or if a screen opens before its pictures.
import { check, openGame } from './browser.mjs';

const SECONDS = 20;
const FIGHTS = [
  { cls: 'fighter', level: 3, chapter: 2, foes: ['goblin', 'skeleton', 'kobold'] },
  { cls: 'wizard', level: 9, chapter: 6, foes: ['drow-warrior', 'spider-broodmother', 'driderling', 'shadow'] },
  { cls: 'ranger', level: 5, chapter: 2, foes: ['duergar-ilyich'], kind: 'boss' },
  { cls: 'monk', level: 12, chapter: 12, foes: ['yaga-shura'], kind: 'boss' },
];

/** Runs inside the page: one look at the board per frame. */
function watch(seconds) {
  return new Promise((done) => {
    const seen = {};
    const note = (what) => (seen[what] = (seen[what] ?? 0) + 1);
    const known = new Map();
    let frames = 0, last = performance.now();
    const start = last;
    const look = (now) => {
      frames++;
      const quick = now - last < 40;
      last = now;
      const stage = document.querySelector('.combat-stage');
      // A won fight leaves by itself: while the next screen loads, this one is still in the page, hidden.
      if (stage?.getClientRects().length) {
        const room = stage.querySelector('.scene-plate > img');
        if (known.has('room') && known.get('room') !== room) note('the room was rebuilt');
        known.set('room', room);
        const scale = parseFloat(stage.style.getPropertyValue('--bf-scale'));
        for (const slot of stage.querySelectorAll('.cast-slot')) {
          const dying = slot.querySelector('.animate-die-fall');
          const art = slot.querySelector('.cast-art > .cast-sprite');
          const name = art?.getAttribute('aria-label') ?? '?';
          const before = known.get(slot);
          const breath = art?.querySelector('.cast-breathe');
          if (breath) {
            const step = new DOMMatrix(getComputedStyle(breath).transform).e / parseFloat(breath.style.getPropertyValue('--frame'));
            if (Math.abs(step - Math.round(step)) > 0.001) note(`${name} was caught between two poses`);
          }
          if (before && before.name === name && before.art !== art) note(`${name} was rebuilt`);
          if (!dying && Number(getComputedStyle(slot.querySelector('.cast-motion')).opacity) < 1) note(`${name} faded while alive`);
          if (window.__pictures.missingPictures(slot).length) note(`${name} had no picture yet`);
          const x = slot.querySelector('.cast-body').getBoundingClientRect().left / scale;
          if (before && before.name === name && quick && !dying && Math.abs(x - before.x) > 30) note(`${name} jumped ${Math.round(Math.abs(x - before.x))} pixels`);
          known.set(slot, { name, art, x });
        }
      }
      if (now - start < seconds * 1000) requestAnimationFrame(look);
      else done({ frames, seen });
    };
    requestAnimationFrame(look);
  });
}

/** Notes any frame where the screen is open and a picture in it isn't there. */
function guard() {
  window.__late = {};
  let shown = '';
  const look = () => {
    const missing = document.documentElement.dataset.curtain ? [] : window.__pictures.missingPictures(document.querySelector('.screen') ?? document);
    if (missing.length) window.__late[window.__at] = (window.__late[window.__at] ?? 0) + 1;
    if (document.documentElement.dataset.curtain && shown !== window.__at) { shown = window.__at; window.__held = [...(window.__held ?? []), shown]; }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}

const pictures = (page) => page.evaluate(async () => { window.__pictures = await import('/src/assets/pictures.ts'); });

await check('no flicker', async ({ browser, url }) => {
  const problems = [];
  const fight = async ({ cls, level, chapter, foes, kind }) => {
    const { page, errors, close } = await openGame(browser, url, { cls, level });
    await pictures(page);
    await page.evaluate(([chapter, foes, kind]) => window.__screens.fight(chapter, foes, kind ?? 'combat', 'flicker', true), [chapter, foes, kind]);
    await page.waitForSelector('.combat-stage');
    await page.waitForTimeout(600);
    const { frames, seen } = await page.evaluate(watch, SECONDS);
    if (frames < SECONDS * 20) problems.push(`${cls}: only ${frames} frames in ${SECONDS} s, too few to judge`);
    for (const [what, times] of Object.entries(seen)) problems.push(`${cls}, chapter ${chapter}: ${what} (${times} frames)`);
    for (const e of errors) problems.push(`${cls}: ${e}`);
    await close();
    return frames;
  };
  const walk = async () => {
    const { page, errors, close } = await openGame(browser, url);
    await pictures(page);
    const network = await page.context().newCDPSession(page);
    await network.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: (10 * 1024 * 1024) / 8, uploadThroughput: (5 * 1024 * 1024) / 8 });
    await page.evaluate(guard);
    for (const name of await page.evaluate(() => window.__screens.SCREENS)) {
      await page.evaluate((n) => { window.__at = n; window.__screens.show(n); }, name);
      await page.waitForTimeout(700);
    }
    const { late, held } = await page.evaluate(() => ({ late: window.__late, held: window.__held ?? [] }));
    for (const [name, frames] of Object.entries(late)) problems.push(`${name}: opened without all its pictures (${frames} frames)`);
    for (const e of errors) problems.push(`screens: ${e}`);
    console.log(`  screens that had to wait for a picture: ${held.join(', ') || 'none'}`);
    await close();
  };
  const frames = await Promise.all(FIGHTS.map(fight));
  // On its own: the processor draws the stage of every screen here, and the fights would lose frames to it.
  await walk();
  console.log(`  ${frames.reduce((a, b) => a + b, 0)} frames of fighting looked at`);
  return problems;
});
