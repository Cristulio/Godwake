// Every drawing must cover a whole number of screen pixels per art pixel, at every window size and Windows scaling.
import { check, inParallel, openGame, show } from './browser.mjs';

const WINDOWS = [
  [1280, 720, 1], [1280, 800, 1], [1366, 768, 1], [1440, 840, 1], [1920, 950, 1], [1920, 1080, 1], [2560, 1440, 1],
  [3440, 1440, 1], [3840, 2160, 1, ['fight', 'camp', 'map', 'event', 'path', 'title']], [1536, 816, 1.25], [1280, 672, 1.5], [1707, 960, 1.5],
];
const only = process.argv.slice(2);

/** Size and position of every drawing on the page, in screen pixels per art pixel. */
function measure() {
  const ratio = devicePixelRatio;
  const art = [
    // The ones shown whole, and the room that waits for its stage, take any size.
    ['.scene:not(.scene-whole) > .scene-plate > img:not(.scene-sketch)', (e) => e.naturalWidth],
    // Somebody lying down is turned a quarter, so their height is what the page sees as width.
    ['.cast-sprite', (e) => (e.style.transform.includes('rotate') ? e.viewBox.baseVal.height : e.viewBox.baseVal.width)],
    ['.cast-crop > i', (e) => e.dataset.w],
    ['.vista img', () => 1246],
    ['.die', () => 44],
  ];
  const out = [];
  for (const [selector, width] of art) {
    for (const e of document.querySelectorAll(selector)) {
      const box = e.getBoundingClientRect();
      if (!box.width || e.closest('.scene-actor')?.style.transform) continue;
      const cell = (box.width * ratio) / width(e);
      const off = Math.abs(box.left * ratio - Math.round(box.left * ratio));
      const inBoard = selector.startsWith('.cast-sprite') || selector.startsWith('.scene');
      if (Math.abs(cell - Math.round(cell)) > 0.01 || cell < 0.99) out.push(`${selector} draws each pixel at ${cell.toFixed(2)}`);
      else if (inBoard && off > 0.05) out.push(`${selector} sits ${off.toFixed(2)} of a pixel off`);
    }
  }
  for (const e of document.querySelectorAll('.place-sign, .combat-screen button, .split-actions button, .hub-deck button, .title-menu button, .title-foot, .split-bar > *, .open-bar > *, .open-on button, .bm-node, .bm-node-tag, .map-told, .voice-box, .turn-face')) {
    const box = e.getBoundingClientRect();
    // The map scrolls up and down, but where you are and where you can go are always in view.
    const far = e.closest('.bm-node-anchor') && !e.closest('.bm-node-anchor').querySelector('.bm-node-current, .bm-node-reachable');
    if (box.width && (box.left < -1 || box.right > innerWidth + 1 || (!far && (box.top < -1 || box.bottom > innerHeight + 1)))) out.push(`"${(e.getAttribute('aria-label') ?? e.textContent).trim().slice(0, 30)}" is cut off by the window`);
  }
  for (const a of document.querySelectorAll('.corner button')) {
    for (const b of document.querySelectorAll('.combat-top button, .split-bar > *, .open-bar > *, .hub-deck button')) {
      const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
      if (p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom) out.push(`"${b.textContent.trim().slice(0, 30)}" is under the corner buttons`);
    }
  }
  return [...new Set(out)];
}

/** Words smaller than this, in real pixels on a 1920x1080 screen, can't be read from a chair. */
const SMALLEST = 18;
/** Screens that aren't laid out like the fight yet. */
const NOT_YET = ['grove', 'library', 'town', 'fight', 'crowd', 'boss', 'giant'];

function smallWords(smallest) {
  const zoom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) * devicePixelRatio;
  const out = new Set();
  const walk = document.createTreeWalker(document.querySelector('.app'), NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const e = walk.currentNode.parentElement, words = walk.currentNode.textContent.trim();
    if (!words || !e.getClientRects().length || e.closest('.sr-only')) continue;
    const size = parseFloat(getComputedStyle(e).fontSize) * zoom;
    if (size < smallest - 0.01) out.add(`"${words.slice(0, 30)}" is ${size.toFixed(1)} pixels tall`);
  }
  return [...out];
}

/** Looks at the picture itself: with the lights off, each art pixel of the room must be one flat square. */
async function flatSquares(page) {
  await page.addStyleTag({ content: '.scene-light,.scene-fire,.scene-actor,.scene-air,.split-view::after,.hub-view::after,.open-view::after,.app::after{display:none!important}.split-panel{box-shadow:none!important}.app:has(.open)::after{display:none!important}' }).then((s) => s.evaluate((e) => (e.id = 'lights-off')));
  const png = await page.screenshot({ animations: 'disabled' });
  const bad = await page.evaluate(async (src) => {
    const img = document.querySelector('.scene-plate > img');
    const box = img.getBoundingClientRect();
    const ratio = devicePixelRatio;
    const { naturalWidth: wide, naturalHeight: tall } = img, cell = Math.round((box.width * ratio) / wide);
    const shot = await createImageBitmap(await (await fetch(src)).blob());
    const canvas = new OffscreenCanvas(shot.width, shot.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(shot, 0, 0);
    const clip = img.closest('.scene').getBoundingClientRect();
    const covers = [...document.querySelectorAll('.cast-slot *, .split-title, .split-caption, .combat-top, .corner, .scene-actor, .scene-actor *, .split-panel, .open-side, .open-bar, .open-on, .chip')].map((e) => e.getBoundingClientRect());
    const free = (x, y) => !covers.some((r) => (x + cell) / ratio > r.left - 4 && x / ratio < r.right + 4 && (y + cell) / ratio > r.top - 4 && y / ratio < r.bottom + 4);
    // The browser may round the picture's corner either way, so the best of the nine offsets counts.
    let best = { seen: 0, broken: Infinity };
    for (const [dx, dy] of [0, -1, 1].flatMap((a) => [0, -1, 1].map((b) => [a, b]))) {
      let seen = 0, broken = 0;
      for (let row = Math.round(tall * 0.3); row < tall * 0.7; row += Math.round(tall / 52)) {
        for (let col = 4; col < wide - 4; col += Math.round(wide / 82)) {
          const x = Math.round(box.left * ratio) + col * cell + dx, y = Math.round(box.top * ratio) + row * cell + dy;
          if (x < clip.left * ratio || x + cell > clip.right * ratio || y < 0 || y + cell > shot.height || !free(x, y)) continue;
          const d = ctx.getImageData(x, y, cell, cell).data;
          seen++;
          for (let i = 4; i < d.length; i += 4) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 6) { broken++; break; }
        }
      }
      if (broken < best.broken) best = { seen, broken };
    }
    return best;
  }, `data:image/png;base64,${png.toString('base64')}`);
  await page.evaluate(() => document.getElementById('lights-off').remove());
  return bad;
}

await check('whole pixels', async ({ browser, url }) => {
  const problems = [];
  const windows = async ([width, height, ratio, names]) => {
    const { page, errors, close } = await openGame(browser, url, { width, height, ratio });
    const where = `${width}x${height}${ratio === 1 ? '' : ` at ${ratio * 100}%`}`;
    for (const name of names) {
      await show(page, name);
      for (const p of await page.evaluate(measure)) problems.push(`${where}, ${name}: ${p}`);
      if (name === 'fight' || name === 'camp') {
        const { seen, broken } = await flatSquares(page);
        // With Windows at 150% the browser draws one column in a hundred a pixel too wide. At a wrong size most squares break.
        if (!seen || broken / seen > 0.06) problems.push(`${where}, ${name}: ${broken} of ${seen} squares of the room aren't flat`);
      }
      if (width === 1920 && height === 1080 && !NOT_YET.includes(name)) for (const p of await page.evaluate(smallWords, SMALLEST)) problems.push(`${where}, ${name}: ${p}`);
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (scroll > 0) problems.push(`${where}, ${name}: ${scroll}px wider than the window`);
    }
    for (const e of errors) problems.push(`${where}: ${e}`);
    await close();
  };
  // The tightest windows, in the longer language, with every move a hero can have.
  const heroes = ['fighter', 'barbarian', 'wizard', 'rogue', 'druid', 'paladin', 'monk', 'bard', 'ranger'].flatMap((cls) => [[cls, 5], [cls, 14]]);
  const tightest = async ([cls, level]) => {
    const { page, close } = await openGame(browser, url, { width: 1280, height: 720, lang: 'es', cls, level });
    for (const [width, height] of [[1280, 720], [1280, 800], [1440, 840]]) {
      await page.setViewportSize({ width, height });
      await show(page, 'fight');
      for (const p of await page.evaluate(measure)) problems.push(`${width}x${height}, ${cls} at level ${level}: ${p}`);
    }
    await close();
  };
  // A choice nobody can see isn't a choice: every event fits in the lowest window, in the longer language.
  const everyEvent = async (cls) => {
    const { page, errors, close } = await openGame(browser, url, { width: 1280, height: 720, lang: 'es', cls, level: 9 });
    await show(page, 'event');
    for (const [id, chapter] of await page.evaluate(() => window.__screens.EVENTS)) {
      await page.evaluate(([id, chapter]) => window.__screens.showEvent(id, chapter), [id, chapter]);
      const over = await page.evaluate(async () => {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const body = document.querySelector('.open-body');
        return body.scrollHeight - body.clientHeight;
      });
      if (over > 0) problems.push(`1280x720, event ${id}, ${cls}: ${over}px don't fit`);
    }
    for (const e of errors) problems.push(`events: ${e}`);
    await close();
  };
  const { page: first, close: done } = await openGame(browser, url);
  const all = only.length ? only : await first.evaluate(() => window.__screens.SCREENS);
  await done();
  const parts = WINDOWS.flatMap(([w, h, ratio, names = all]) => [0, 1].map((k) => [w, h, ratio, names.filter((_, i) => i % 2 === k)]));
  await inParallel([...parts.filter((p) => p[3].length).map((p) => () => windows(p)), ...(only.length ? [] : heroes.map((h) => () => tightest(h))), ...(!only.length || only.includes('event') ? ['fighter', 'wizard'].map((cls) => () => everyEvent(cls)) : [])], 9, (job) => job());
  return problems.sort();
});
