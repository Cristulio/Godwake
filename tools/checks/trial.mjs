// Plays the trial of the new fight from choosing a hero to Karzok, with each hero, at several window sizes,
// and looks for words that don't fit, uneven pixels, a slow picture, a touched save, bodies that leap or vanish,
// too much flashing, notes that cover a choice, and blows that don't do what was promised.
// `node tools/checks/trial.mjs [fighter|ranger|wizard] [take]` plays one. Pictures go to .screens/trial-*.png
import { check, inParallel } from './browser.mjs';
import { readNote, spots } from './notes.mjs';
import { chromium } from 'playwright';

const RUNS = [
  { who: 'fighter', size: [1584, 861, 1], lang: 'en', take: '1' }, { who: 'fighter', size: [3440, 1440, 1], lang: 'es', take: '2' }, { who: 'fighter', size: [1280, 720, 1], lang: 'es', take: '3' },
  { who: 'ranger', size: [1920, 1080, 1], lang: 'es' }, { who: 'wizard', size: [1536, 816, 1.25], lang: 'en' }, { who: 'wizard', size: [1280, 800, 1], lang: 'es' },
  // Six against one: two rows of them, and some called in the middle of the fight.
  { who: 'wizard', size: [1280, 720, 1], lang: 'es', many: true }, { who: 'fighter', size: [1920, 1080, 1], lang: 'en', many: true },
];
const [only, take] = process.argv.slice(2);
const KEY = { fighter: '1', ranger: '2', wizard: '3' };

/** What doesn't fit on the page right now. */
function fits() {
  const out = [], seen = (e) => e.getClientRects().length > 0, say = (e) => (e.textContent ?? '').trim().slice(0, 28);
  for (const e of document.querySelectorAll('.fight-key, .fight-key > *, .fight-turn, .take-words, .loot-words, .fight-odds, .fight-have, .fight-end, .fight-end > *, .fight-states')) if (seen(e) && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 5) && getComputedStyle(e).display !== 'inline') out.push(`"${say(e)}" doesn't fit`);
  for (const e of document.querySelectorAll('.fight-key, .fight-plate, .fight-plan, .fight-menu button, .fight-turn, .fight-end, .fight-potion, .fight-have > *, .fight-odds, .fight-log, .take-card, .take button:not(.loot-chest), .gear-slots li')) {
    const r = e.getBoundingClientRect();
    if (seen(e) && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)) out.push(`"${say(e)}" leaves the window`);
  }
  const log = document.querySelector('.fight-log')?.getBoundingClientRect();
  const menu = [...document.querySelectorAll('.fight-side > *, .fight-potion, .fight-end')].filter(seen).map((e) => e.getBoundingClientRect());
  for (const e of document.querySelectorAll('.fight-bar, .fight-name, .fight-states li')) {
    const r = e.getBoundingClientRect();
    if (seen(e) && menu.some((m) => m.left < r.right - 1 && r.left < m.right - 1 && m.top < r.bottom - 1 && r.top < m.bottom - 1)) out.push(`the menu covers "${say(e) || e.className}"`);
  }
  for (const e of document.querySelectorAll('.fight-bar, .fight-plan, .fight-side > *, .fight-potion, .fight-end, .fight-menu button, .fight-turn')) {
    const r = e.getBoundingClientRect();
    if (log && seen(e) && getComputedStyle(e).opacity !== '0' && log.left < r.right - 1 && r.left < log.right - 1 && log.top < r.bottom - 1 && r.top < log.bottom - 1) out.push(`the log covers "${say(e) || e.className}"`);
  }
  const boxes = [...document.querySelectorAll('.fight-menu button, .fight-turn, .corner button, .fight-top h1')].map((e) => [say(e) || e.getAttribute('aria-label'), e.getBoundingClientRect()]);
  boxes.forEach(([a, p], i) => boxes.slice(i + 1).forEach(([b, q]) => { if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) out.push(`"${a}" and "${b}" overlap`); }));
  for (const c of document.querySelectorAll('.fight-stage canvas, .figure-view canvas')) {
    const r = c.getBoundingClientRect(), cell = (r.width * devicePixelRatio) / c.width;
    if (Math.abs(cell - Math.round(cell)) > 0.01) out.push(`the picture draws each pixel at ${cell.toFixed(2)}`);
  }
  return out;
}

/** Watches every picture the fight paints: `window.__seen` counts what no eye should meet. */
async function watch() {
  const { Director } = await import('/src/components/fight/director.ts');
  const seen = (window.__seen = { frames: 0, wrong: {}, flashes: 0 });
  const note = (what) => (seen.wrong[what] = (seen.wrong[what] ?? 0) + 1);
  const past = new WeakMap(), { tick } = Director.prototype;
  Director.prototype.tick = function (ms, speed, width, height) {
    const picture = tick.call(this, ms, speed, width, height);
    if (!this.actors.has('player')) return picture;
    const was = past.get(this) ?? { bodies: new Map(), dim: 0 }, bodies = new Map();
    seen.frames++;
    for (const [id, a] of this.actors) {
      const body = picture.figures.find((f) => f.sheet === a.sheet), { go, travel } = this.frameOf(a), who = id === 'player' ? 'the hero' : a.figure.book.moves.charge ? 'Karzok' : 'an enemy';
      if (!body) { note(`${who} vanished`); continue; }
      const x = a.x + this.offset(a, go, travel), before = was.bodies.get(id);
      if (before && Math.abs(x - before.x) > 10 + 2.4 * Math.min(ms, 100) * speed) note(`${who} leaped`);
      if (before && !a.dead && Math.max(body.gain / before.gain, before.gain / body.gain) > 1.08 + 0.4 * Math.min(1, (ms * speed) / 200)) note(`the light on ${who} popped`);
      bodies.set(id, { x, gain: body.gain });
    }
    if (document.querySelector('.combat-verdict') && [...this.actors.values()].some((a) => a.dead && this.now - a.diedAt < 1000)) note('the fight ended before the last one fell');
    if (picture.dim < was.dim) note('the room went dark');
    past.set(this, { bodies, dim: picture.dim });
    return picture;
  };
  // More than three flashes a second over a quarter of the picture can hurt people (WCAG 2.3.1).
  const [w, h] = [32, 13], small = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
  const cells = Array.from({ length: w * h }, () => ({ top: 0, low: 1, up: true, turns: [] }));
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const look = (now) => {
    const canvas = document.querySelector('.fight-ready canvas');
    if (canvas) {
      small.drawImage(canvas, 0, 0, w, h);
      const { data } = small.getImageData(0, 0, w, h);
      let many = 0;
      cells.forEach((c, i) => {
        const v = 0.2126 * lin(data[i * 4]) + 0.7152 * lin(data[i * 4 + 1]) + 0.0722 * lin(data[i * 4 + 2]);
        if (c.up) c.top = Math.max(c.top, v); else c.low = Math.min(c.low, v);
        if (c.up ? c.top - v >= 0.1 : v - c.low >= 0.1) { c.up = !c.up; c.top = c.low = v; c.turns.push(now); }
        while (c.turns[0] < now - 1000) c.turns.shift();
        if (c.turns.length > 6) many++;
      });
      seen.flashes = Math.max(seen.flashes, many / cells.length);
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}

/** The hero's plain blow on the first enemy, as the rules resolved it. */
async function strike() {
  const { useGameStore } = await import('/src/stores/gameStore.ts');
  const press = (key) => window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  const foe = () => useGameStore.getState().combat.combatants.find((c) => c.kind === 'monster').instance.hp.current, before = foe(), last = useGameStore.getState().combat.lastAttack?.id;
  press('1');
  await new Promise((r) => setTimeout(r, 120));
  if (document.querySelector('.fight-pick')) press('1');
  await new Promise((r) => setTimeout(r, 120));
  const { lastAttack } = useGameStore.getState().combat;
  return lastAttack && lastAttack.id !== last ? { lost: before - foe(), before, hit: lastAttack.hit, crit: lastAttack.crit } : null;
}

await check('the trial', async ({ url }) => {
  // The other checks draw without a graphics card. This one needs it.
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const problems = [];
  let struck = 0;
  const runs = only ? [{ who: only, size: [1584, 861, 1], lang: 'en', take: take ?? '1' }] : RUNS;
  await inParallel(runs, 8, async ({ who, size: [width, height, ratio], lang, take, many }) => {
    const where = `${who} ${width}x${height} ${lang}${many ? ' against six' : ''}`, say = (p) => problems.push(`${where}: ${p}`);
    const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: ratio })).newPage();
    page.on('pageerror', (e) => say(e.message));
    page.on('console', (m) => m.type() === 'error' && !/ERR_FAILED/.test(m.text()) && say(m.text().slice(0, 200)));
    await page.route(/cloudflareinsights/, (r) => r.abort());
    await page.goto(url, { timeout: 90000 });
    await page.evaluate((locale) => {
      localStorage.setItem('godwake-settings', JSON.stringify({ state: { locale, firstRunSeen: true, autoBattle: false }, version: 0 }));
      localStorage.setItem('godwake-save-slot-0', '{"state":{"mine":1},"version":1}');
    }, lang);
    await page.goto(`${url}?trial`, { timeout: 90000 });
    const shot = (n) => page.screenshot({ path: `.screens/trial-${who}-${width}${many ? '-many' : ''}-${n}.png` });
    const look = async (at) => { for (const p of await page.evaluate(fits)) say(`${at}: ${p}`); };
    await page.evaluate(watch);
    await page.waitForSelector('.take-card canvas');
    await page.waitForTimeout(900);
    await look('choosing');
    await shot('who');
    if (many) await page.locator('.take > .flex button').first().click();
    await page.keyboard.press(KEY[who]);
    const steps = [], frames = [];
    let notes = 0, blows = 0, hits = 0;
    for (let i = 0; i < 420 && steps.at(-1) !== 'end'; i++) {
      await page.waitForTimeout(160);
      const at = await page.evaluate(() => (document.querySelector('.combat-verdict button') ? 'verdict' : document.querySelector('.fight-ready') ? 'fight' : document.querySelector('.gear') ? 'gear' : document.querySelector('.loot-out') ? 'take' : document.querySelector('.loot-open') ? '' : document.querySelector('.loot') ? 'chest' : document.querySelector('.trial-end') ? 'end' : null));
      if (!at) continue;
      if (at !== steps.at(-1)) {
        steps.push(at);
        await page.waitForTimeout(700);
        if (at === 'fight') {
          // The ranger shoots once before anything else.
          await page.waitForSelector('.fight-key:enabled', { timeout: 20000 });
          await look('fight');
          const foe = await page.locator('.fight-body').first().boundingBox();
          await page.mouse.move(foe.x + foe.width / 2, foe.y + foe.height / 2);
          await page.waitForTimeout(450);
          await look('pointing');
          if (!(await page.$('.fight-odds'))) say('pointing at an enemy says nothing');
          await shot(`fight${steps.length}`);
          const promise = await page.evaluate(() => document.querySelector('.fight-odds [data-damage]')?.dataset.damage.split('-').map(Number));
          if (!promise || !(await page.$('.fight-loss'))) say('pointing at an enemy promises nothing');
          if (steps.length === 1)
            for (const { i, name } of await page.evaluate(spots)) {
              notes++;
              for (const p of (await readNote(page, i, [2, 2])) ?? ['no note']) say(`the note of "${name}" ${p}`);
            }
          await page.mouse.move(2, 2);
          const real = await page.evaluate(strike);
          if (!real) say('the keys 1 and 1 strike nobody');
          else if (promise) {
            blows++;
            const [low, high] = promise;
            if (real.hit) hits++;
            if (real.hit && !real.crit && (real.lost < Math.min(low, real.before) || real.lost > high)) say(`promised ${low} to ${high}, did ${real.lost}`);
          }
          const auto = page.locator('.fight-menu button').nth(0);
          if ((await auto.getAttribute('aria-pressed')) === 'false') await auto.evaluate((e) => e.click());
          // The first rounds at normal speed, the rest at four times.
          await page.waitForTimeout(2500);
          const pace = page.locator('.fight-menu button').nth(1);
          for (let k = 0; k < 2 && !/4/.test(await pace.textContent()); k++) await pace.evaluate((e) => e.click());
          frames.push(await page.evaluate(() => new Promise((done) => {
            const t = []; const go = (n) => { t.push(n); if (t.length < 121) requestAnimationFrame(go); else done(t.slice(1).map((v, k) => v - t[k]).sort((a, b) => a - b)[114]); }; requestAnimationFrame(go);
          })));
        }
        await look(at);
        if (at !== 'fight') await shot(`${at}${steps.length}`);
        // The next fight begins by hand and at normal speed, like the first: at four times, a leap looks like a run.
        if (at === 'verdict') await page.evaluate(async () => { const { useSettingsStore } = await import('/src/stores/settingsStore.ts'); useSettingsStore.getState().setAutoBattle(false); useSettingsStore.getState().setSpeed(1); });
        if (at === 'verdict') await page.evaluate(() => document.querySelector('.combat-verdict button')?.click());
        if (at === 'chest') await page.keyboard.press('Enter');
        if (at === 'take') await page.keyboard.press(take ?? 'Enter');
        if (at === 'gear') await page.keyboard.press('Enter');
      } else if (at === 'fight' && i % 12 === 0) await look('fighting');
    }
    if (steps.at(-1) !== 'end') say(`never ended: ${steps.join(', ')}`);
    if (frames.some((ms) => ms > 34)) say(`one frame in twenty takes ${Math.round(Math.max(...frames))} ms`);
    if ((await page.evaluate(() => localStorage.getItem('godwake-save-slot-0'))) !== '{"state":{"mine":1},"version":1}') say("it touched the player's save");
    const seen = await page.evaluate(() => window.__seen);
    for (const [what, times] of Object.entries(seen.wrong)) say(`${what} (${times} frames of ${seen.frames})`);
    if (seen.frames < 300) say(`only ${seen.frames} pictures watched`);
    if (notes < 10) say(`only ${notes} notes read`);
    struck += hits;
    if (seen.flashes > 0.25) say(`${Math.round(seen.flashes * 100)}% of the picture flashes more than three times in a second`);
    console.log(`  ${where}: ${steps.join(' > ')}, ${seen.frames} pictures, ${notes} notes, ${hits} of ${blows} blows hit, flashing ${Math.round(seen.flashes * 100)}%, slowest frames ${frames.map((f) => Math.round(f)).join(' and ')} ms`);
    await page.close();
  });
  await browser.close();
  if (!only && !struck) problems.push('no blow hit, so no promise was tested');
  // The same words are looked at many times. Once is enough to know.
  return [...new Set(problems.map((p) => p.replace(/: (choosing|fight|pointing|fighting|verdict|chest|take|end): /, ': ')))].sort();
});
