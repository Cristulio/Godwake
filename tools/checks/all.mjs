// Every check, on one server. The flicker check runs alone because it measures time.
import { spawn } from 'node:child_process';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'error', server: { port: 0, hmr: false, watch: null } });
await server.listen();
const env = { ...process.env, GAME_URL: server.resolvedUrls.local[0] };

const run = (name) =>
  new Promise((done) => {
    let said = '';
    const child = spawn(process.execPath, [`tools/checks/${name}.mjs`], { env });
    for (const out of [child.stdout, child.stderr]) out.on('data', (d) => (said += d));
    child.on('close', (code) => {
      console.log(said.trimEnd());
      done(code === 0);
    });
  });

const results = [await run('flicker'), ...(await Promise.all(['pixels', 'hover', 'look', 'sight', 'book'].map(run))), await run('fights'), await run('deck'), await run('opening'), await run('lost'), await run('trial')];
await server.close();
process.exitCode = results.every(Boolean) ? 0 : 1;
