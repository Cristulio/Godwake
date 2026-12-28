// Photographs the new fight: node tools/checks/stage.mjs [class] [width]x[height]
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { openGame } from './browser.mjs';

const [cls = 'fighter', size = '1584x861', foes = 'goblin,skeleton,plaguebound-cur', every = '260', lang = 'en'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const server = await createServer({ logLevel: 'error', server: { port: 0, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const { page, errors } = await openGame(browser, `${server.resolvedUrls.local[0]}?stage`, { cls, level: 3, width, height, lang });
page.on('console', (m) => m.type() === 'error' && console.log('console:', m.text().slice(0, 300)));
await page.evaluate((all) => window.__screens.fight(1, all, all[0].startsWith('duergar') ? 'boss' : 'combat', 'checks', false), foes.split(','));
await page.waitForSelector('.fight-ready', { timeout: 15000 }).catch(() => console.log('never ready'));
await page.waitForTimeout(1600);
const shot = (n) => page.screenshot({ path: `.screens/${process.env.REEL ?? 'stage'}-${n}.png` });
await shot(0);
// The game plays by itself and the camera keeps shooting.
await page.locator('.fight-menu button').nth(1).click();
for (let i = 1; i < 24; i++) { await shot(i); await page.waitForTimeout(Number(every)); }
console.log(errors);
await browser.close();
await server.close();
