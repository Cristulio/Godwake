/**
 * How far a good player gets: whole lives with the same seeds, the fights played by Auto and by
 * somebody who thinks every move through (thinker.ts). Outside the fights both choose the same way.
 * The distance between the two is what playing well is worth, and the second figure is the real
 * difficulty for a person, which the Auto figures of sim-tiers say nothing about.
 *
 *   CLASSES=fighter LIVES=2 TIER=full npx tsx scripts/sim-skill.ts     (about 1 to 4 minutes a life)
 *   FIRST=900 picks the seeds, MAXROOMS=60 stops early, PLAYOUTS=3 how hard it thinks.
 */
import { getClass } from '../src/content/classes';
import type { ClassId } from '../src/schemas/ids';
import { CLASSES, avg, buyCheapestFirst, installSoul, liveLife, relicsOfEachKind, seedMath, type LifeRecord, type Player, type SoulSpec } from './sim-live';
import { thinker, type Decision } from './thinker';

const LIVES = Number(process.env.LIVES ?? 2), FIRST = Number(process.env.FIRST ?? 900), PLAYOUTS = Number(process.env.PLAYOUTS ?? 3);
const maxRooms = process.env.MAXROOMS ? Number(process.env.MAXROOMS) : undefined;
const TIER = { bare: { renown: 0, relics: 0, chapters: 0 }, mid: { renown: 350, relics: 0, chapters: 3 }, full: { renown: 1200, relics: 3, chapters: 6 } }[process.env.TIER ?? 'full']!;
const classes = (process.env.CLASSES?.split(',') ?? CLASSES) as ClassId[];

const lowest = (life: LifeRecord) => life.fights.filter((f) => f.won && f.hpOut < 0.25).length;
const line = (who: string, life: LifeRecord) =>
  `${who} ${life.cleared ? 'FINISHED' : `died in chapter ${life.chapter} (${life.fights.at(-1)?.kind}: ${life.fights.at(-1)?.foes})`}, ${life.fights.length} fights of ${avg(life.fights.map((f) => f.rounds)).toFixed(1)} rounds, won ${lowest(life)} below 25% HP, gold left ${life.goldLeft}`;

for (const classId of classes) {
  const subs = getClass(classId).subclasses;
  for (let i = 0; i < LIVES; i++) {
    const seed = FIRST + i, base = { classId, subclassId: subs[seed % subs.length]?.id };
    const spec: SoulSpec = { ...base, upgrades: buyCheapestFirst(base, TIER.renown), relics: relicsOfEachKind(TIER.relics, seed), chaptersCleared: TIER.chapters };
    const decisions: Decision[] = [];
    const play = (inFight: Player): LifeRecord => {
      seedMath(seed);
      installSoul(spec);
      return liveLife(spec, { seed, inFight, maxRooms });
    };
    const from = Date.now();
    console.log(line(`${classId} ${base.subclassId} ${seed} auto   `, play('bot')));
    console.log(line(`${classId} ${base.subclassId} ${seed} thinker`, play(thinker(PLAYOUTS, decisions))), `| other than Auto ${Math.round((100 * decisions.filter((d) => !d.sameAsAuto).length) / Math.max(1, decisions.length))}% | ${Math.round((Date.now() - from) / 1000)} s`);
  }
}
