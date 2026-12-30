/**
 * How hard each hero is to start with: how often a soul with no upgrades beats the boss of
 * chapter 1 when Auto plays. The shares go into src/content/heroDifficulty.ts.
 *
 *   npx tsx scripts/sim-hero-difficulty.ts
 *   LIVES=500 CLASSES=fighter npx tsx scripts/sim-hero-difficulty.ts
 */
import { CLASSES, installSoul, liveLife, share, table } from './sim-live';
import type { ClassId } from '../src/schemas/ids';

const LIVES = Number(process.env.LIVES ?? 3000);
const classes = (process.env.CLASSES?.split(',') ?? CLASSES) as ClassId[];

const rows = classes.map((classId) => {
  let won = 0;
  for (let i = 0; i < LIVES; i++) {
    installSoul({ classId });
    const life = liveLife({ classId }, { seed: 90_000 + i, maxRooms: 14 });
    if (life.fights.some((f) => f.kind === 'boss' && f.chapter === 1 && f.won)) won++;
  }
  return [classId, share(won, LIVES)];
});
console.log(table(['class', 'beats chapter 1'], rows));
