/**
 * Looks for dead cards and must-haves: the same soul and seeds, with and without one
 * thing. MODE picks the thing:
 *   blessings  one blessing already on the soul when the descent begins
 *   upgrades   one Grove node at full rank, alone on a bare soul
 *   drop       one Grove node taken away from a soul of this tier: what it was carrying
 *   relics     one relic worn, alone
 *
 *   MODE=blessings TIER=mid LIVES=150 npx tsx scripts/sim-choices.ts
 *   MODE=upgrades LIVES=300 npx tsx scripts/sim-choices.ts
 */
import { getClass } from '../src/content/classes';
import { LEGENDARIES, canEquipLegendary } from '../src/content/legendaries';
import { blessingsFor, giveBlessing } from '../src/engine/character/blessings';
import { buildPlayerCharacter, presetCreationInput } from '../src/engine/character/defaultCharacter';
import { useCharacterStore } from '../src/stores/characterStore';
import { CLASSES, avg, buyCheapestFirst, groveNodes, installSoul, liveLife, relicsForSlots, table, type SoulSpec } from './sim-live';
import type { ClassId } from '../src/schemas/ids';

const LIVES = Number(process.env.LIVES ?? 150);
const MODE = process.env.MODE ?? 'blessings';
const RENOWN = { bare: 0, mid: 350, full: 1200 }[process.env.TIER ?? 'bare'] ?? 0;
const classes = (process.env.CLASSES?.split(',') ?? CLASSES) as ClassId[];

interface Subject {
  id: string;
  cost: number;
  change: (spec: SoulSpec) => SoulSpec;
  onStart?: () => void;
}

function subjects(classId: ClassId, subclassId: string): Subject[] {
  if (MODE === 'upgrades') {
    return groveNodes(classId).map((u) => ({
      id: u.id,
      cost: Array.from({ length: u.maxRank }, (_, i) => u.costForRank(i + 1)).reduce((a, b) => a + b, 0),
      change: (s) => ({ ...s, upgrades: { ...s.upgrades, [u.id]: u.maxRank } }),
    }));
  }
  if (MODE === 'drop') {
    return Object.keys(buyCheapestFirst({ classId, subclassId }, RENOWN)).map((id) => ({
      id,
      cost: 0,
      change: (s) => ({ ...s, upgrades: Object.fromEntries(Object.entries(s.upgrades ?? {}).filter(([k]) => k !== id)) }),
    }));
  }
  if (MODE === 'relics') {
    return LEGENDARIES.filter((l) => !l.ascendant && canEquipLegendary(l.id, classId)).map((l) => ({
      id: l.id,
      cost: 0,
      change: (s) => ({ ...s, relics: [l.id] }),
    }));
  }
  return blessingsFor(buildPlayerCharacter(presetCreationInput(classId))).map((b) => ({
    id: b.id,
    cost: 0,
    change: (s) => s,
    onStart: () => useCharacterStore.setState((c) => ({ character: giveBlessing(c.character!, b.id) })),
  }));
}

/** Paired differences in rooms, by thing and class. */
const diffs = new Map<string, Map<ClassId, number[]>>();
const costs = new Map<string, number>();
for (const classId of classes) {
  const subs = getClass(classId).subclasses;
  for (let i = 0; i < LIVES; i++) {
    const subclassId = subs[i % subs.length].id;
    const base: SoulSpec = {
      classId,
      subclassId,
      upgrades: buyCheapestFirst({ classId, subclassId }, RENOWN),
      relics: relicsForSlots(classId, RENOWN >= 1200 ? 3 : 0, i),
    };
    const play = (spec: SoulSpec, onStart?: () => void) => {
      installSoul(spec);
      return liveLife(spec, { seed: 700_000 + i, fullChain: true, onStart }).rooms;
    };
    const without = play(base);
    for (const s of subjects(classId, subclassId)) {
      const byClass = diffs.get(s.id) ?? new Map<ClassId, number[]>();
      byClass.set(classId, [...(byClass.get(classId) ?? []), play(s.change(base), s.onStart) - without]);
      diffs.set(s.id, byClass);
      costs.set(s.id, s.cost);
    }
  }
}

const margin = (d: number[]) => {
  const m = avg(d);
  return (1.96 * Math.sqrt(avg(d.map((x) => (x - m) ** 2)))) / Math.sqrt(d.length);
};
const signed = (x: number) => `${x >= 0 ? '+' : ''}${x.toFixed(1)}`;
const rows = [...diffs]
  .map(([id, byClass]) => ({ id, all: [...byClass.values()].flat(), byClass }))
  .sort((a, b) => avg(b.all) - avg(a.all))
  .map(({ id, all, byClass }) => [
    id,
    `${signed(avg(all))} ±${margin(all).toFixed(1)}`,
    ...(MODE === 'upgrades' ? [costs.get(id)!, signed((100 * avg(all)) / costs.get(id)!)] : []),
    ...classes.map((c) => (byClass.has(c) ? signed(avg(byClass.get(c)!)) : '-')),
  ]);
console.log(`${MODE}: rooms gained by a life that has it, same seeds, tier ${process.env.TIER ?? 'bare'}, ${LIVES} lives per class. ±95% margin on the pooled figure.\n`);
console.log(table([MODE, 'rooms gained', ...(MODE === 'upgrades' ? ['full cost', 'per 100 renown'] : []), ...classes], rows));
