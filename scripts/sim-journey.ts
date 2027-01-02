/**
 * The road of one soul, life after life: it starts with nothing, spends its renown between lives
 * the cheapest node first, and goes down again until it beats the game (or LIVES run out).
 * What a roguelite stands on: how many lives until the first win, and whether each life gets further.
 *
 *   CLASSES=fighter SOULS=12 npx tsx scripts/sim-journey.ts
 *   PLAYER=careless plays like a first-timer.  FIRST=1 picks the seeds.
 */
import { getClass } from '../src/content/classes';
import type { ClassId } from '../src/schemas/ids';
import { useMetaStore } from '../src/stores/metaStore';
import { CLASSES, avg, buyCheapestFirst, installSoul, liveLife, seedMath, type LifeRecord, type Player, type SoulSpec } from './sim-live';

const SOULS = Number(process.env.SOULS ?? 12), LIVES = Number(process.env.LIVES ?? 40), FIRST = Number(process.env.FIRST ?? 1);
const player = (process.env.PLAYER ?? 'bot') as Player;
const classes = (process.env.CLASSES?.split(',') ?? CLASSES) as ClassId[];

for (const classId of classes) {
  const subs = getClass(classId).subclasses;
  for (let soul = FIRST; soul < FIRST + SOULS; soul++) {
    const spec: SoulSpec = { classId, subclassId: subs[soul % subs.length]?.id };
    const lives: LifeRecord[] = [];
    let renown = 0, cleared = 0, relics: SoulSpec['relics'] = [];
    while (lives.length < LIVES && !lives.at(-1)?.cleared) {
      const seed = soul * 1000 + lives.length;
      seedMath(seed);
      installSoul({ ...spec, upgrades: buyCheapestFirst(spec, renown), relics, chaptersCleared: cleared });
      const life = liveLife({ ...spec, chaptersCleared: cleared }, { seed, player, firstLife: lives.length === 0 });
      lives.push(life);
      renown += life.renown;
      cleared = Math.max(cleared, life.bosses);
      relics = useMetaStore.getState().ownedRelics.slice(0, 3);
    }
    console.log(JSON.stringify({ classId, soul, won: lives.at(-1)!.cleared, lives: lives.length, renown: Math.round(renown), chapters: lives.map((l) => (l.cleared ? 12 : l.chapter)), fights: Math.round(avg(lives.map((l) => l.fights.length)) * lives.length) }));
  }
}
