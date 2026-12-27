/**
 * Class viability and difficulty by upgrade tier, through the live stores (sim-live).
 *
 * Every class (its subclasses in turn) plays independent lives of the full 14-chapter
 * road at four stages of a soul:
 *   bare  no Grove, no relics
 *   mid   350 renown in the Grove, bought cheapest first (casters skip weapon nodes)
 *   full  1200 renown and 3 relics
 *   max   every Grove node and 9 relics
 *
 * Read: the class band (relative, not flat), how deep each tier gets, how hard and how
 * long the fights of each chapter are.
 *
 *   npx tsx scripts/sim-tiers.ts
 *   LIVES=600 CLASSES=fighter TIERS=bare,mid npx tsx scripts/sim-tiers.ts
 *   DUMP=lives.json npx tsx scripts/sim-tiers.ts   (every life and fight, for closer reading)
 *   FROM=a.json,b.json npx tsx scripts/sim-tiers.ts   (tables from earlier dumps, so classes can run side by side)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { getClass } from '../src/content/classes';
import {
  CLASSES,
  avg,
  buyCheapestFirst,
  installSoul,
  liveLife,
  mean,
  relicsForSlots,
  share,
  table,
  type FightRecord,
  type LifeRecord,
  type SoulSpec,
} from './sim-live';
import type { ClassId } from '../src/schemas/ids';

const LIVES = Number(process.env.LIVES ?? 300);
const ASCENSION = Number(process.env.ASCENSION ?? 0);
const classes = (process.env.CLASSES?.split(',') ?? CLASSES) as ClassId[];
const TIERS = {
  bare: { renown: 0, relics: 0, chapters: 0 },
  mid: { renown: 350, relics: 0, chapters: 3 },
  full: { renown: 1200, relics: 3, chapters: 6 },
  max: { renown: Infinity, relics: 9, chapters: 11 },
} as const;
type Tier = keyof typeof TIERS;
const tiers = (process.env.TIERS?.split(',') ?? Object.keys(TIERS)) as Tier[];

interface Life {
  classId: ClassId;
  subclassId: string;
  tier: Tier;
  rec: LifeRecord;
}
const lives: Life[] = (process.env.FROM?.split(',') ?? []).flatMap((f) => JSON.parse(readFileSync(f, 'utf-8')) as Life[]);
for (const classId of process.env.FROM ? [] : classes) {
  const subs = getClass(classId).subclasses;
  for (const tier of tiers) {
    const t = TIERS[tier];
    for (let i = 0; i < LIVES; i++) {
      const subclassId = subs[i % subs.length].id;
      const upgrades = buyCheapestFirst({ classId, subclassId }, t.renown);
      const spec: SoulSpec = { classId, subclassId, upgrades, relics: relicsForSlots(classId, t.relics, i), chaptersCleared: t.chapters };
      installSoul(spec);
      lives.push({ classId, subclassId, tier, rec: liveLife(spec, { seed: 90_000 + i, fullChain: true, ascension: ASCENSION }) });
    }
  }
}

if (process.env.DUMP) writeFileSync(process.env.DUMP, JSON.stringify(lives));

const summary = (recs: LifeRecord[]) => [
  recs.length,
  mean(recs.map((r) => r.chapter)),
  mean(recs.map((r) => r.rooms)),
  share(recs.filter((r) => r.bosses >= 11).length, recs.length),
  share(recs.filter((r) => r.chapter >= 14).length, recs.length),
  share(recs.filter((r) => r.cleared).length, recs.length),
  avg(recs.map((r) => r.level)).toFixed(1),
  avg(recs.map((r) => r.renown)).toFixed(0),
];
const HEAD = ['lives', 'chapter of death', 'rooms', 'beats Velnaris %', 'reaches Ch14 %', 'clears Ch14 %', 'level', 'renown'];

console.log(`Ascension ${ASCENSION}, 14-chapter road, ±95% margin\n`);
console.log(table(['tier', 'class', ...HEAD], tiers.flatMap((tier) => classes.map((c) => [tier, c, ...summary(lives.filter((l) => l.tier === tier && l.classId === c).map((l) => l.rec))]))));
console.log('\nBy subclass\n');
console.log(
  table(
    ['tier', 'class', 'subclass', ...HEAD],
    tiers.flatMap((tier) => classes.flatMap((c) => getClass(c).subclasses.map((s) => [tier, c, s.id, ...summary(lives.filter((l) => l.tier === tier && l.subclassId === s.id).map((l) => l.rec))]))),
  ),
);

const chapters = Array.from({ length: 14 }, (_, i) => i + 1);
for (const tier of tiers) {
  const recs = lives.filter((l) => l.tier === tier).map((l) => l.rec);
  const fights = recs.flatMap((r) => r.fights);
  const cell = (fs: FightRecord[]) => (fs.length === 0 ? ['-', '-'] : [share(fs.filter((f) => f.won).length, fs.length), avg(fs.map((f) => f.rounds)).toFixed(1)]);
  console.log(`\nTier ${tier}: chapters, all classes pooled\n`);
  console.log(
    table(
      ['chapter', 'souls that enter', 'die in it %', 'fight win %', 'rounds', 'elite win %', 'rounds', 'boss win %', 'rounds', 'boss over in 2 %', 'fights over 8 rounds %'],
      chapters.map((ch) => {
        const entered = recs.filter((r) => r.chapter >= ch).length;
        const inCh = fights.filter((f) => f.chapter === ch);
        const of = (k: FightRecord['kind']) => inCh.filter((f) => f.kind === k);
        const wonBoss = of('boss').filter((f) => f.won);
        return [
          ch,
          entered,
          share(recs.filter((r) => r.chapter === ch && !r.cleared).length, entered),
          ...cell(of('combat')),
          ...cell(of('elite')),
          ...cell(of('boss')),
          share(wonBoss.filter((f) => f.rounds <= 2).length, wonBoss.length),
          share(inCh.filter((f) => f.rounds > 8).length, inCh.length),
        ];
      }),
    ),
  );
}
