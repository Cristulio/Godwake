// Opens fights with every picture arriving late: `node tools/checks/opening.mjs`
// Fails if a die, a blow, a sound of one or a loss of health comes before the room and everyone in it are painted,
// or if a picture that never arrives keeps the fight from going on. Pictures go to .screens/opening-*.png
import { chromium } from 'playwright';
import { check, inParallel, openGame } from './browser.mjs';

const LATE = 2500;
/** An empty `lost` means everything arrives, late. */
const OPENINGS = [
  { name: 'the bow shoots first', cls: 'ranger', foes: ['goblin', 'skeleton'] },
  { name: 'the enemies go first', cls: 'fighter', foes: ['goblin', 'kobold'], first: true },
  { name: 'it plays itself', cls: 'fighter', foes: ['goblin', 'kobold'], auto: true },
  { name: 'an enemy never arrives', cls: 'ranger', foes: ['goblin', 'skeleton'], first: true, lost: /figures\/skeleton\// },
  { name: 'the hero never arrives', cls: 'fighter', foes: ['goblin'], first: true, lost: /figures\/fighter\// },
  { name: 'the room never arrives', cls: 'fighter', foes: ['goblin'], first: true, lost: /assets\/rooms\// },
  { name: 'the old fights wait too', cls: 'ranger', foes: ['goblin', 'skeleton'], chapter: 3, late: /scenes|sprites/ },
];
/** A fight that lost a picture goes on without it after this long. */
const GIVES_UP = 17000;
/** What the hero and the enemies do to each other makes one of these sounds. */
const BLOWS = /swing|hit|hurt|dice|block|miss|clang|death/;

/** Keeps the time of everything that should wait, and of the first picture with everybody in it. */
async function watch() {
  const { Painter } = await import('/src/components/fight/painter.ts');
  const { audioEngine } = await import('/src/engine/audio/AudioEngine.ts');
  const { useGameStore } = await import('/src/stores/gameStore.ts');
  const seen = (window.__opening = { start: 0, mounted: null, painted: null, acts: [] });
  const now = () => Math.round(performance.now() - seen.start);
  const note = (what) => seen.start && seen.acts.push([now(), what]);
  const { draw } = Painter.prototype, { playSfx } = audioEngine;
  Painter.prototype.draw = function (picture) {
    draw.call(this, picture);
    const all = useGameStore.getState().combat?.combatants.length;
    if (this.room && all && picture.figures.length >= all && picture.dim > 0) seen.painted ??= now();
  };
  audioEngine.playSfx = function (id) { note(id); return playSfx.call(this, id); };
  let health = '', dice = false;
  const look = () => {
    if (seen.start && document.querySelector('.fight, .combat-screen')) seen.mounted ??= now();
    const said = [...document.querySelectorAll('.fight-bar > b, .cast-hp')].map((e) => e.textContent).join();
    if (health && said !== health) note(`health ${health} to ${said}`);
    health = said;
    const up = !!document.querySelector('.dice-overlay');
    if (up && !dice) note('the die');
    dice = up;
    const old = document.querySelector('.combat-stage');
    if (old && [...old.querySelectorAll('.scene-plate > img')].every((i) => i.complete && i.naturalWidth)) seen.painted ??= now();
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
  window.__begin = ({ chapter = 1, foes, first, auto }) => {
    seen.start = performance.now();
    window.__screens.fight(chapter, foes, 'combat', 'opening', !!auto);
    const { combat, setCombat } = useGameStore.getState();
    if (first) setCombat({ ...combat, lastAttack: undefined, attackEvents: undefined, turnOrder: [...combat.turnOrder.slice(1), 'player'] });
  };
}

await check('fights wait for everyone', async ({ url }) => {
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const problems = [];
  await inParallel(OPENINGS, 4, async (o) => {
    const { page, errors, close } = await openGame(browser, url, { cls: o.cls, level: 3, width: 1584, height: 861 });
    // The program itself arrives on time. Only the pictures are late.
    await page.evaluate(() => import('/src/components/fight/FightScreen.tsx'));
    await page.route(o.late ?? /assets\/(figures|rooms)\/.*\.webp$/, async (r) => {
      if (o.lost?.test(r.request().url())) return;
      await new Promise((done) => setTimeout(done, LATE));
      await r.continue().catch(() => {});
    });
    await page.evaluate(watch);
    await page.evaluate((o) => window.__begin(o), { ...o, lost: undefined, late: undefined });
    await page.waitForFunction((lost) => lost ? window.__opening.acts.some(([, what]) => what === 'the die') : window.__opening.painted !== null, !!o.lost, { timeout: 40000 }).catch(() => {});
    await page.waitForTimeout(3500);
    const { mounted, painted, acts } = await page.evaluate(() => window.__opening);
    await page.screenshot({ path: `.screens/opening-${o.name.replaceAll(' ', '-')}.png` });
    const blows = acts.filter(([, what]) => BLOWS.test(what) || / to |die/.test(what));
    console.log(`  ${o.name}: everyone painted at ${painted} ms, then ${blows.slice(0, 5).map(([at, what]) => `${what} at ${at}`).join(', ')}`);
    const die = acts.find(([, what]) => what === 'the die')?.[0];
    if (die === undefined) problems.push(`${o.name}: no die ever rolled`);
    else if (o.lost ? die - mounted > GIVES_UP : die > painted + 4000) problems.push(`${o.name}: the first die took until ${die} ms`);
    if (!acts.some(([, what]) => what.startsWith('health'))) problems.push(`${o.name}: nobody was hurt`);
    if (!o.lost && painted === null) problems.push(`${o.name}: not everybody was ever painted`);
    if (!o.lost) for (const [at, what] of blows) if (painted === null || at < painted) problems.push(`${o.name}: ${what} at ${at} ms, and everyone was painted at ${painted} ms`);
    problems.push(...errors.map((e) => `${o.name}: ${e}`));
    await close();
  });
  await browser.close();
  return problems;
});
