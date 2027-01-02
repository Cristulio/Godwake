// Shared by the checks: the dev server, a browser, and a page with the game in a known state.
import { chromium } from 'playwright';
import { createServer } from 'vite';

/** Runs `job({ browser, url })` with a server and a browser, and leaves with an error if it returns problems. */
export async function check(name, job) {
  const started = Date.now();
  const server = process.env.GAME_URL ? null : await createServer({ logLevel: 'error', server: { port: 0, hmr: false, watch: null } });
  await server?.listen();
  const url = process.env.GAME_URL ?? server.resolvedUrls.local[0];
  // Without a graphics card, so the fights are the old ones, as on a phone. The checks of the new ones bring a browser of their own.
  const browser = await chromium.launch({ args: ['--mute-audio', '--disable-3d-apis'] });
  let problems;
  try {
    // The first visit makes the dev server prepare every file. Done alone, the pages that follow all start alike.
    await (await openGame(browser, url)).close();
    problems = await job({ browser, url });
  } finally {
    await browser.close();
    await server?.close();
  }
  for (const p of problems) console.log(`  ${p}`);
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${name}: ${problems.length ? `${problems.length} problems` : 'no problems'} (${Math.round((Date.now() - started) / 1000)} s)`);
  process.exitCode = problems.length ? 1 : 0;
}

/** A page with the game open. `errors` fills up with whatever breaks while it runs. */
export async function openGame(browser, url, { width = 1920, height = 950, ratio = 1, lang = 'en', cls = 'fighter', level = 1, touch = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: ratio, hasTouch: touch });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/cloudflareinsights/, (r) => r.abort());
  // Several checks start at once, and each page asks the server for every file.
  await page.goto(url, { timeout: 90000 });
  await page.waitForSelector('#root > *', { state: 'attached', timeout: 10000 }).catch(async () => {
    await page.reload();
    await page.waitForSelector('#root > *', { state: 'attached' });
  });
  await page.evaluate(async ([cls, lang, level]) => {
    window.__screens = await import('/tools/checks/screens.ts');
    await window.__screens.ready;
    window.__screens.begin(cls, lang, level);
  }, [cls, lang, level]);
  return { page, errors, close: () => context.close() };
}

export async function show(page, name) {
  await page.evaluate((n) => window.__screens.show(n), name);
  // A frame for the new screen to replace the old one, then until its pictures are up and no text is still being typed.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForFunction(() => {
    const words = document.body.innerText;
    window.__still = window.__words === words ? (window.__still ?? 0) + 1 : 0;
    window.__words = words;
    // A typed line is all there from the start; what hasn't been typed yet is see-through.
    const typing = [...document.querySelectorAll('[aria-hidden] > .opacity-0')].some((e) => e.textContent);
    return !typing && window.__still >= 3 && (document.querySelector('.scene-plate > img, .vista img')?.complete || document.querySelector('.figure-view[data-ready]')) && !document.querySelector('.scene-stage:not([data-ready])') && !document.documentElement.dataset.curtain && !document.querySelector('.section-title.animate-pulse');
  }, null, { polling: 120 });
  await page.waitForTimeout(400);
}

/** Splits `items` over `n` workers. */
export async function inParallel(items, n, work) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(n, queue.length) }, async () => {
    while (queue.length) await work(queue.shift());
  }));
}
