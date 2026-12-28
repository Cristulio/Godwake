// Plays the trial from choosing a hero to Karzok: node tools/checks/trial.mjs [1|2|3] [width]x[height] [en|es]
import { chromium } from 'playwright';
import { createServer } from 'vite';

const [who = '1', size = '1584x861', lang = 'en', tag = 'trial'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const server = await createServer({ logLevel: 'error', server: { port: 0, hmr: false, watch: null } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width, height } });
const wrong = [];
page.on('pageerror', (e) => wrong.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/ERR_FAILED/.test(m.text()) && wrong.push(m.text().slice(0, 300)));
await page.route(/cloudflareinsights/, (r) => r.abort());
await page.goto(url);
await page.evaluate((locale) => {
  const s = JSON.parse(localStorage.getItem('godwake-settings') ?? '{"state":{}}');
  localStorage.setItem('godwake-settings', JSON.stringify({ ...s, state: { ...s.state, locale, firstRunSeen: true } }));
}, lang);
const saved = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /save/.test(k))));
const before = await saved();
await page.goto(`${url}?trial`);
const shot = (n) => page.screenshot({ path: `.screens/${tag}-${n}.png` });
await page.waitForSelector('.take-card canvas');
await page.waitForTimeout(1500);
await shot('who');
await page.keyboard.press(who);
const steps = [];
for (let i = 0; i < 260; i++) {
  await page.waitForTimeout(250);
  const at = await page.evaluate(() => (document.querySelector('.combat-verdict button') ? 'verdict' : document.querySelector('.fight-ready') ? 'fight' : document.querySelector('.take-stats') ? 'take' : document.querySelector('.take .flex') ? 'end' : 'wait'));
  if (at === 'fight' && (await page.locator('.fight-menu button').nth(1).getAttribute('aria-pressed')) === 'false') { await page.waitForTimeout(900); await shot(`fight${steps.filter((s) => s === 'verdict').length}`); await page.locator('.fight-menu button').nth(1).click(); }
  if (at !== steps.at(-1) && at !== 'wait') steps.push(at);
  if (at === 'verdict') { await shot(`verdict${steps.filter((s) => s === 'verdict').length}`); await page.locator('.combat-verdict button').click(); }
  if (at === 'take') { await page.waitForTimeout(1200); await shot('take'); await page.keyboard.press(process.env.TAKE ?? '1'); }
  if (at === 'end') { await page.waitForTimeout(400); await shot('end'); break; }
}
console.log(steps.join(' > '), '| errors:', wrong, '| save untouched:', (await saved()) === before);
await browser.close();
await server.close();
