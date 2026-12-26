/**
 * First rooms: how often does a brand-new soul lose rooms 1, 2 and 3 of its very
 * first life? Two players per class: the Auto-Battle bot, and a careless first-timer
 * who only presses the plain attack (see sim-live).
 *
 * TARGET: the first room teaches. The careless player keeps it under about 5% deaths
 * with every starter class (fighter, wizard, ranger). Rooms 2 and 3 are allowed to
 * bite, and nothing past the first room may get easier.
 *
 *   npx tsx scripts/sim-first-rooms.ts
 *   LATER=1 npx tsx scripts/sim-first-rooms.ts   (the opening room of every later life)
 *   LIVES=2000 CLASSES=fighter npx tsx scripts/sim-first-rooms.ts
 */
import { CLASSES, installSoul, liveLife, share, table, type LifeRecord, type Player } from './sim-live';
import type { ClassId } from '../src/schemas/ids';

const LIVES = Number(process.env.LIVES ?? 4000);
const firstLife = process.env.LATER !== '1';
const classes = (process.env.CLASSES?.split(',') ?? CLASSES) as ClassId[];

const rows: (string | number)[][] = [];
const byFoe = new Map<string, { n: number; lost: number }>();

for (const classId of classes) {
  for (const player of ['bot', 'careless'] as Player[]) {
    const lives: LifeRecord[] = [];
    for (let i = 0; i < LIVES; i++) {
      installSoul({ classId });
      lives.push(liveLife({ classId }, { seed: 50_000 + i, player, maxRooms: 3, firstLife }));
    }
    const diedIn = (room: number) => lives.filter((l) => l.fights.some((f) => !f.won && f.room === room)).length;
    const [d1, d2, d3] = [diedIn(1), diedIn(2), diedIn(3)];
    const hpAfter = lives.map((l) => l.fights[0]).filter((f) => f.won).map((f) => f.hpOut).sort((a, b) => a - b);
    const rounds = lives.reduce((s, l) => s + l.fights[0].rounds, 0) / LIVES;
    rows.push([classId, player, share(d1, LIVES), share(d2, LIVES - d1), share(d3, LIVES - d1 - d2), share(d1 + d2 + d3, LIVES), rounds.toFixed(1), hpAfter.length > 0 ? `${Math.round(100 * hpAfter[hpAfter.length >> 1])}%` : 'n/a']);
    for (const l of lives) {
      const key = `${player} | ${l.fights[0].foes}`;
      const cell = byFoe.get(key) ?? { n: 0, lost: 0 };
      cell.n += 1;
      if (!l.fights[0].won) cell.lost += 1;
      byFoe.set(key, cell);
    }
  }
}

console.log(`${firstLife ? 'First life' : 'Later life'}, soul with no upgrades, ${LIVES} lives per row. Death % per room among those who reached it, ±95% margin.\n`);
console.log(table(['class', 'player', 'room 1', 'room 2', 'room 3', 'dead by room 3', 'rounds in room 1', 'median HP after room 1'], rows));
console.log(`\nRoom 1 by who is in it (all classes above pooled)\n`);
console.log(table(['player', 'foes', 'death %', 'fights'], [...byFoe].sort().map(([k, c]) => [...k.split(' | '), share(c.lost, c.n), c.n])));
