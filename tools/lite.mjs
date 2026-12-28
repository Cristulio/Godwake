// Builds release/Godwake.exe: the whole game in one small Windows file, for testing.
// Saves live in %APPDATA%\\Godwake.exe, under the fixed port in neutralino.config.json. Change neither the name nor the port, or players lose them.
import { execSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';

const run = (command) => execSync(command, { stdio: 'inherit' });
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const config = JSON.parse(readFileSync('neutralino.config.json', 'utf8'));
config.version = version;
config.modes.window.title = `Godwake ${version}`;
const built = 'neutralino.build.json';

function pack(settings, file) {
  writeFileSync(built, JSON.stringify(settings));
  try {
    run(`npx neu build --release --embed-resources --clean --config-file ${built}`);
  } finally {
    rmSync(built);
  }
  copyFileSync('release/lite/Godwake/Godwake-win_x64.exe', file);
}

run('npx vite build --mode lite --outDir dist-lite');
if (!existsSync('bin/neutralino-win_x64.exe')) run('npx neu update');
// The same game with a seat for the player script of `tools/checks/exe.mjs`, on another port and off the screen.
cpSync('dist-lite', 'dist-check', { recursive: true });
writeFileSync('dist-check/index.html', readFileSync('dist-lite/index.html', 'utf8').replace('</body>', '<script src="http://127.0.0.1:9377/player.js"></script></body>'));
const seat = structuredClone(config);
seat.port += 1;
seat.url = '/?windowed';
seat.documentRoot = seat.cli.resourcesPath = '/dist-check/';
Object.assign(seat.modes.window, { icon: '/dist-check/favicon.png', center: false, x: 12000, y: 12000 });
pack(seat, 'release/check.exe');
rmSync('dist-check', { recursive: true });
pack(config, 'release/Godwake.exe');
console.log(`release/Godwake.exe, version ${version}, ${(statSync('release/Godwake.exe').size / 1024 / 1024).toFixed(1)} MB`);
