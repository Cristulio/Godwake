// Opens release/check.exe (the same game as Godwake.exe, with a seat for a player script), plays it by clicking,
// closes it, opens it again and expects the same game. `npm run lite` makes it.
// It uses a data folder of its own, so it never touches anybody's saves.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const EXE = resolve('release/check.exe');
const SECONDS = Number(process.argv[2] ?? 40);
if (!existsSync(EXE)) throw new Error(`${EXE} isn't there: run "npm run lite" first`);

/** Runs inside the game: writes something down and leaves through the game's own door. */
async function leaver() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 60 && !document.querySelector('.title-logo'); i++) await wait(250);
  const exit = [...document.querySelectorAll('.title-menu button')].find((e) => /^(Exit game|Salir del juego)$/.test(e.textContent.trim()));
  const kept = localStorage.getItem('exe-check');
  localStorage.setItem('exe-check', 'written just before leaving');
  setTimeout(() => exit?.click(), 300);
  return { problems: exit ? [] : ['there is no way out on the title screen'], visited: [], kept };
}

/** Runs inside the game, twice: on the title, where it opens the trial of the new fight, and in the trial, which it plays to the end. */
async function challenger() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (find) => { for (let i = 0; i < 480; i++) { const e = find(); if (e) return e; await wait(125); } return null; };
  const button = (words) => [...document.querySelectorAll('button')].find((e) => words.test(e.textContent.trim()));
  if (!/trial/.test(location.search)) {
    // A saved game opens where it was left, and the button is only on the title.
    await wait(2500);
    const door = button(/^(Try the new fight|Prueba la pelea nueva)$/);
    if (door) door.click();
    else location.assign(`${location.pathname}?windowed&trial`);
    return new Promise(() => {});
  }
  const problems = [], visited = [];
  window.addEventListener('error', (e) => problems.push(e.message ?? 'something did not load'), true);
  window.addEventListener('unhandledrejection', (e) => problems.push(String(e.reason)));
  (await until(() => document.querySelector('.take-card canvas') && document.querySelector('.take-card')))?.click();
  let frame = 0;
  for (let i = 0; i < 900; i++) {
    await wait(125);
    const menu = [...document.querySelectorAll('.fight-menu button')];
    if (document.querySelector('.fight-ready') && !visited.includes('fight')) {
      visited.push('fight');
      frame = await new Promise((done) => { const t = []; const go = (n) => { t.push(n); if (t.length < 121) requestAnimationFrame(go); else done(Math.round(t.slice(1).map((v, k) => v - t[k]).sort((a, b) => a - b)[114])); }; requestAnimationFrame(go); });
    }
    if (menu[0]?.getAttribute('aria-pressed') === 'false') menu[0].click();
    if (menu[1] && !/4/.test(menu[1].textContent)) menu[1].click();
    document.querySelector('.combat-verdict button')?.click();
    document.querySelector('.loot:not(.loot-open) .loot-chest')?.click();
    if (document.querySelector('.loot-out:not(.loot-taken)')) { visited.push('take one'); document.querySelector('.loot-thing').click(); }
    document.querySelector('.gear > button')?.click();
    if (document.querySelector('.trial-end')) { visited.push(document.querySelector('.take h1').textContent); break; }
  }
  if (visited.length < 2) problems.push(`the trial stopped at ${visited}`);
  if (frame > 34) problems.push(`the new fight is slow: ${frame} ms a frame`);
  return { problems, visited, frame, save: localStorage.getItem('godwake-save-slot-0') };
}

/** Runs inside the game. Presses what a player would, then says how it went. */
async function player(seconds) {
  const wait = (ms) => new Promise((r) => later(r, ms));
  // The game opens in the computer's language, and this player knows the buttons by their English words.
  const chosen = JSON.parse(localStorage.getItem('godwake-settings') ?? '{}');
  if (chosen.state?.locale !== 'en') {
    localStorage.setItem('godwake-settings', JSON.stringify({ version: 3, ...chosen, state: { ...chosen.state, locale: 'en' } }));
    location.reload();
    return new Promise(() => {});
  }
  const [later, every] = [window.setTimeout.bind(window), window.setInterval.bind(window)];
  const problems = [];
  window.addEventListener('error', (e) => problems.push(e.message ?? `${e.target.src} didn't load`), true);
  window.addEventListener('unhandledrejection', (e) => problems.push(String(e.reason)));
  window.setTimeout = (f, d = 0, ...a) => later(f, d / 6, ...a);
  window.setInterval = (f, d = 0, ...a) => every(f, Math.max(4, d / 6), ...a);
  for (let i = 0; i < 60 && !document.querySelector('.scene-plate > img, .vista img'); i++) await wait(250);
  const version = document.querySelector('.title-version')?.textContent;

  const FORWARD = /^(Continue|Got it|Skip|Play as|Descend|Go deeper|Open the map|Level up|Leave|Break camp|Wake|Next|Begin|New Game|Start|Onward|Walk|Equip|Fight|Close your eyes)\b/i;
  const AVOID = /Abandon|Turn back|^Back|Title screen|Pack|What you wear|ledger|×$|Caravan|Delete|Settings|Español|new fight|Exit game|Credits/i;
  const words = (e) => `${e.getAttribute('aria-label') ?? ''} ${e.textContent}`.replace(/\s+/g, ' ').trim();
  const visited = new Set();
  let last = '', still = 0, fights = 0, wasFight = false;
  for (const end = performance.now() + seconds * 1000; performance.now() < end; await wait(110)) {
    const fight = !!document.querySelector('.combat-screen, .fight-stage');
    if (fight && !wasFight) fights++;
    wasFight = fight;
    const where = `${document.querySelector('.app')?.dataset.screen}${fight ? ' fight' : document.querySelector('.map-frame') ? ' map' : ''}`;
    visited.add(where);
    const layer = [...document.querySelectorAll('.modal, .coach-note')].at(-1) ?? document;
    const open = [...layer.querySelectorAll('button:not(:disabled)')].filter((e) => e.getBoundingClientRect().width && !e.closest('.corner') && e.getAttribute('aria-disabled') !== 'true');
    still = document.body.innerText === last ? still + 1 : 0;
    last = document.body.innerText;
    if (still > 150) { problems.push(`stuck at ${where}: ${open.map(words).join(' | ').slice(0, 200)}`); break; }
    // Auto has to be on.
    const first = open.find((e) => /^AUTO$/.test(words(e)) && e.getAttribute('aria-pressed') === 'false');
    const choices = open.filter((e) => !AVOID.test(words(e)));
    const next = first ?? choices.find((e) => FORWARD.test(words(e))) ?? (fight ? null : choices[Math.floor(Math.random() * choices.length)]);
    (next ?? document.elementFromPoint(5, innerHeight / 2))?.click();
  }
  const { state } = JSON.parse(localStorage.getItem('godwake-save-slot-0') ?? '{}');
  return {
    problems: [...new Set(problems)], visited: [...visited], fights,
    saved: state?.character ? `${state.character.name}, level ${state.character.level}, ${state.deathCount} deaths` : null,
    version, window: `${innerWidth}x${innerHeight} at ${devicePixelRatio * 100}%`, home: location.origin,
  };
}

let data = mkdtempSync(join(tmpdir(), 'godwake-exe-'));
let heard = () => {};
let play = SECONDS;
let script = player;
const server = createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'POST') {
    let body = '';
    req.on('data', (d) => (body += d)).on('end', () => { res.end(); heard(JSON.parse(body)); });
  } else {
    res.setHeader('Content-Type', 'text/javascript');
    res.end(`(${script})(${play}).catch((e) => ({ problems: [String(e)], visited: [] })).then((r) => fetch('http://127.0.0.1:9377/', { method: 'POST', body: JSON.stringify(r) }))`);
  }
}).listen(9377, '127.0.0.1');

async function session(seconds) {
  play = seconds;
  const game = spawn(EXE, [], { stdio: 'ignore', env: { ...process.env, WEBVIEW2_USER_DATA_FOLDER: data } });
  const said = await new Promise((done, fail) => {
    heard = done;
    setTimeout(() => fail(new Error('the game never answered')), (seconds + 30) * 1000).unref();
  }).catch((e) => ({ problems: [e.message], visited: [] }));
  const gone = new Promise((r) => game.once('exit', r));
  if (script === leaver) {
    const left = await Promise.race([gone.then(() => true), new Promise((r) => setTimeout(() => r(false), 8000))]);
    if (!left) said.problems.push('Exit game does not close the window');
  }
  // Let the browser write its storage, then close the window the hard way.
  await new Promise((r) => setTimeout(r, 1500));
  if (game.exitCode === null) {
    game.kill();
    await gone;
  }
  await new Promise((r) => setTimeout(r, 1000));
  return said;
}

const first = await session(SECONDS);
const again = await session(0);
script = challenger;
const trial = await session(90);
script = player;
const after = await session(0);
const clean = () => rmSync(data, { recursive: true, force: true, maxRetries: 8, retryDelay: 500 });
clean();
data = mkdtempSync(join(tmpdir(), 'godwake-exe-'));
script = leaver;
const out = await session(0);
const back = await session(0);
server.close();
clean();

const problems = [...first.problems, ...again.problems, ...trial.problems, ...after.problems, ...out.problems, ...back.problems];
if (back.kept !== 'written just before leaving') problems.push('Exit game loses what was saved last');
if (!first.fights) problems.push('it never got to a fight');
if (!first.saved) problems.push('nothing was saved after playing');
if (first.saved !== again.saved) problems.push(`before closing: ${first.saved}. After opening again: ${again.saved}`);
if (after.saved !== first.saved) problems.push(`the trial changed the save: ${after.saved}`);
for (const p of problems) console.log(`  ${p}`);
console.log(`  version ${first.version}, window ${first.window}, ${first.home}`);
console.log(`  ${first.fights} fights; saw ${first.visited.join(', ')}; kept ${again.saved}`);
console.log(`  the new fight: ${trial.visited.join(', ')}, ${trial.frame} ms a frame`);
console.log(`${problems.length ? 'FAIL' : 'ok  '} Windows file`);
process.exit(problems.length ? 1 : 0);
