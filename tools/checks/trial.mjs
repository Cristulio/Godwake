// Plays the trial of the new fight from choosing a hero to Karzok, with each hero, at several window sizes,
// and looks for words that don't fit, uneven pixels, a slow picture and a touched save.
// `node tools/checks/trial.mjs [fighter|ranger|wizard] [take]` plays one. Pictures go to .screens/trial-*.png
import { check, inParallel } from './browser.mjs';
import { chromium } from 'playwright';

const RUNS = [
  { who: 'fighter', size: [1584, 861, 1], lang: 'en', take: '1' }, { who: 'fighter', size: [3440, 1440, 1], lang: 'es', take: '2' }, { who: 'fighter', size: [1280, 720, 1], lang: 'es', take: '3' },
  { who: 'ranger', size: [1920, 1080, 1], lang: 'es' }, { who: 'wizard', size: [1536, 816, 1.25], lang: 'en' }, { who: 'wizard', size: [1280, 800, 1], lang: 'es' },
];
const [only, take] = process.argv.slice(2);
const KEY = { fighter: '1', ranger: '2', wizard: '3' };

/** What doesn't fit on the page right now. */
function fits() {
  const out = [], seen = (e) => e.getClientRects().length > 0, say = (e) => (e.textContent ?? '').trim().slice(0, 28);
  for (const e of document.querySelectorAll('.fight-key, .fight-key span, .fight-turns li, .take-words, .combat-detail, .combat-dock > *')) if (seen(e) && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 5) && getComputedStyle(e).display !== 'inline') out.push(`"${say(e)}" doesn't fit`);
  for (const e of document.querySelectorAll('.fight-key, .fight-plate, .fight-plan, .fight-menu button, .fight-turns li, .take-card, .take button')) {
    const r = e.getBoundingClientRect();
    if (seen(e) && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)) out.push(`"${say(e)}" leaves the window`);
  }
  const deck = document.querySelector('.fight-deck')?.getBoundingClientRect();
  for (const e of document.querySelectorAll('.fight-plate')) if (deck && e.getBoundingClientRect().bottom > deck.top + 1) out.push(`the deck covers "${say(e)}"`);
  const boxes = [...document.querySelectorAll('.fight-menu button, .fight-turns li, .corner button, .fight-top h1')].map((e) => [say(e) || e.getAttribute('aria-label'), e.getBoundingClientRect()]);
  boxes.forEach(([a, p], i) => boxes.slice(i + 1).forEach(([b, q]) => { if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) out.push(`"${a}" and "${b}" overlap`); }));
  for (const c of document.querySelectorAll('.fight-stage canvas, .figure-view canvas')) {
    const r = c.getBoundingClientRect(), cell = (r.width * devicePixelRatio) / c.width;
    if (Math.abs(cell - Math.round(cell)) > 0.01) out.push(`the picture draws each pixel at ${cell.toFixed(2)}`);
  }
  return out;
}

await check('the trial', async ({ url }) => {
  // The other checks draw without a graphics card. This one needs it.
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const problems = [];
  const runs = only ? [{ who: only, size: [1584, 861, 1], lang: 'en', take: take ?? '1' }] : RUNS;
  await inParallel(runs, 3, async ({ who, size: [width, height, ratio], lang, take }) => {
    const where = `${who} ${width}x${height} ${lang}`, say = (p) => problems.push(`${where}: ${p}`);
    const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: ratio })).newPage();
    page.on('pageerror', (e) => say(e.message));
    page.on('console', (m) => m.type() === 'error' && !/ERR_FAILED/.test(m.text()) && say(m.text().slice(0, 200)));
    await page.route(/cloudflareinsights/, (r) => r.abort());
    await page.goto(url);
    await page.evaluate((locale) => {
      localStorage.setItem('godwake-settings', JSON.stringify({ state: { locale, firstRunSeen: true, autoBattle: false }, version: 0 }));
      localStorage.setItem('godwake-save-slot-0', '{"state":{"mine":1},"version":1}');
    }, lang);
    await page.goto(`${url}?trial`);
    const shot = (n) => page.screenshot({ path: `.screens/trial-${who}-${width}-${n}.png` });
    const look = async (at) => { for (const p of await page.evaluate(fits)) say(`${at}: ${p}`); };
    await page.waitForSelector('.take-card canvas');
    await page.waitForTimeout(900);
    await look('choosing');
    await shot('who');
    await page.keyboard.press(KEY[who]);
    const steps = [], frames = [];
    for (let i = 0; i < 420 && steps.at(-1) !== 'end'; i++) {
      await page.waitForTimeout(160);
      const at = await page.evaluate(() => (document.querySelector('.combat-verdict button') ? 'verdict' : document.querySelector('.fight-ready') ? 'fight' : document.querySelector('.take-stats') ? 'take' : document.querySelector('.take .flex') ? 'end' : null));
      if (!at) continue;
      if (at !== steps.at(-1)) {
        steps.push(at);
        await page.waitForTimeout(700);
        if (at === 'fight') {
          await look('fight');
          const foe = await page.locator('.fight-body').first().boundingBox();
          await page.mouse.move(foe.x + foe.width / 2, foe.y + foe.height / 2);
          await page.waitForTimeout(450);
          await look('pointing');
          if (!(await page.$('.foe-note'))) say('pointing at an enemy says nothing');
          await shot(`fight${steps.length}`);
          const auto = page.locator('.fight-menu button').nth(1);
          if ((await auto.getAttribute('aria-pressed')) === 'false') await auto.evaluate((e) => e.click());
          // The first rounds at normal speed, the rest at four times.
          await page.waitForTimeout(2500);
          const pace = page.locator('.fight-menu button').nth(2);
          for (let k = 0; k < 2 && !/4/.test(await pace.textContent()); k++) await pace.evaluate((e) => e.click());
          frames.push(await page.evaluate(() => new Promise((done) => {
            const t = []; const go = (n) => { t.push(n); if (t.length < 121) requestAnimationFrame(go); else done(t.slice(1).map((v, k) => v - t[k]).sort((a, b) => a - b)[114]); }; requestAnimationFrame(go);
          })));
        }
        await look(at);
        if (at !== 'fight') await shot(`${at}${steps.length}`);
        if (at === 'verdict') await page.evaluate(() => document.querySelector('.combat-verdict button')?.click());
        if (at === 'take') await page.keyboard.press(take);
      } else if (at === 'fight' && i % 12 === 0) await look('fighting');
    }
    if (steps.at(-1) !== 'end') say(`never ended: ${steps.join(', ')}`);
    if (frames.some((ms) => ms > 34)) say(`one frame in twenty takes ${Math.round(Math.max(...frames))} ms`);
    if ((await page.evaluate(() => localStorage.getItem('godwake-save-slot-0'))) !== '{"state":{"mine":1},"version":1}') say("it touched the player's save");
    console.log(`  ${where}: ${steps.join(' > ')}, slowest frames ${frames.map((f) => Math.round(f)).join(' and ')} ms`);
    await page.close();
  });
  await browser.close();
  // The same words are looked at many times. Once is enough to know.
  return [...new Set(problems.map((p) => p.replace(/: (choosing|fight|pointing|fighting|verdict|take|end): /, ': ')))].sort();
});
