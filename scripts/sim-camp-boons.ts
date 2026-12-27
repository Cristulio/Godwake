/**
 * What is each campfire choice worth? One soul, the same seeds, a different answer at
 * the camps under test (the first three camps play the default, later ones sleep). A boon that never wins on
 * any class is a dead card; one that always wins is not a choice.
 *
 *   CAMPS=1 npx tsx scripts/sim-camp-boons.ts          (one camp)
 *   CAMPS=4,7,10 TIER=full LIVES=400 npx tsx scripts/sim-camp-boons.ts
 */
import { getClass } from '../src/content/classes';
import {
  CLASSES,
  avg,
  buyCheapestFirst,
  campOffer,
  defaultCamp,
  installSoul,
  liveLife,
  relicsForSlots,
  table,
  type CampPick,
  type SoulSpec,
} from './sim-live';
import type { ClassId } from '../src/schemas/ids';

const LIVES = Number(process.env.LIVES ?? 200);
const CAMPS = (process.env.CAMPS ?? '1').split(',').map(Number);
const TIER = process.env.TIER ?? 'full';
const [RENOWN, RELICS] = TIER === 'bare' ? [0, 0] : TIER === 'mid' ? [350, 0] : TIER === 'full' ? [1200, 3] : [Infinity, 9];
const classes = (process.env.CLASSES?.split(',') ?? CLASSES) as ClassId[];
const OPTIONS = ['nothing', 'rest', 'risk', 'boon 1', 'boon 2', 'boon 3'] as const;
type Option = (typeof OPTIONS)[number];

const rooms = new Map<string, number[]>();
const names = new Map<string, Set<string>>();
for (const classId of classes) {
  const subs = getClass(classId).subclasses;
  for (let i = 0; i < LIVES; i++) {
    const subclassId = subs[i % subs.length].id;
    const upgrades = buyCheapestFirst({ classId, subclassId }, RENOWN);
    const spec: SoulSpec = { classId, subclassId, upgrades, relics: relicsForSlots(classId, RELICS, i), chaptersCleared: 11 };
    for (const option of OPTIONS) {
      let reached = false;
      installSoul(spec);
      const rec = liveLife(spec, {
        seed: 300_000 + i,
        fullChain: true,
        camp: (c, camp): CampPick => {
          if (!CAMPS.includes(camp)) return camp > 3 ? 'rest' : defaultCamp(c, camp);
          reached = true;
          if (!option.startsWith('boon')) return option as CampPick;
          const boon = campOffer(camp, c)[Number(option.slice(5)) - 1];
          const seen = names.get(option) ?? new Set();
          names.set(option, seen.add(boon.id));
          return { boon: boon.id };
        },
      });
      // Every option shares its seed up to the camp, so a life that never gets there says nothing.
      if (!reached) break;
      const key = `${classId}|${option}`;
      rooms.set(key, [...(rooms.get(key) ?? []), rec.rooms]);
    }
  }
}

/** Mean rooms gained over taking nothing, paired by seed. */
function gain(cs: ClassId[], option: Option): string {
  const d = cs.flatMap((c) => {
    const base = rooms.get(`${c}|nothing`) ?? [];
    return (rooms.get(`${c}|${option}`) ?? []).map((r, i) => r - base[i]);
  });
  const m = avg(d);
  const sd = Math.sqrt(avg(d.map((x) => (x - m) ** 2)));
  return `${m >= 0 ? '+' : ''}${m.toFixed(1)} ±${((1.96 * sd) / Math.sqrt(Math.max(1, d.length))).toFixed(1)}`;
}

const tested = OPTIONS.filter((o) => o !== 'nothing');
console.log(`Camps ${CAMPS.join(', ')}, soul tier ${TIER}, up to ${LIVES} lives per class. Rooms gained over taking nothing, same seeds, ±95% margin.\n`);
console.log(
  table(
    ['class', 'lives that got there', 'rooms with nothing', ...tested.map((o) => (names.has(o) ? [...names.get(o)!].join(' / ') : o))],
    [
      ...classes.map((c) => [c, (rooms.get(`${c}|nothing`) ?? []).length, avg(rooms.get(`${c}|nothing`) ?? []).toFixed(1), ...tested.map((o) => gain([c], o))]),
      ['all', classes.reduce((s, c) => s + (rooms.get(`${c}|nothing`) ?? []).length, 0), '', ...tested.map((o) => gain(classes, o))],
    ],
  ),
);
