// Photographs the new fight: node tools/checks/stage.mjs [class] [width]x[height]
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { openGame } from './browser.mjs';

const [cls = 'fighter', size = '1584x861'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const server = await createServer({ logLevel: 'error', server: { port: 0, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const { page, errors } = await openGame(browser, `${server.resolvedUrls.local[0]}?stage`, { cls, level: 3, width, height });
page.on('console', (m) => m.type() === 'error' && console.log('console:', m.text().slice(0, 300)));
await page.evaluate(() => window.__screens.fight(1, ['goblin', 'skeleton', 'plaguebound-cur']));
await page.waitForSelector('.fight-ready', { timeout: 15000 }).catch(() => console.log('never ready'));
await page.waitForTimeout(1600);
const shot = (n) => page.screenshot({ path: `.screens/stage-${n}.png` });
await shot(0);
await page.keyboard.press('1');
await page.waitForTimeout(450);
await shot(1);
await page.keyboard.press('2');
for (let i = 2; i < 8; i++) { await page.waitForTimeout(i < 5 ? 120 : 330); await shot(i); }
console.log(errors);
await browser.close();
await server.close();
