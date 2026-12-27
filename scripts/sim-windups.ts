/**
 * Is a boss's wind-up worth fearing? Splits every boss turn into winding up, landing the
 * wound-up action, and everything else, and compares how much of the hero's maximum HP
 * each one costs. A wind-up that lands for less than an ordinary turn is a gift.
 *
 *   TIER=1200 LIVES=60 npx tsx scripts/sim-windups.ts
 */
import { getClass } from '../src/content/classes';
import { getMonster } from '../src/content/monsters';
import { CLASSES, avg, buyCheapestFirst, installSoul, liveLife, relicsForSlots, share, table, type SoulSpec } from './sim-live';

const LIVES = Number(process.env.LIVES ?? 60);
const RENOWN = Number(process.env.TIER ?? 1200);

type Kind = 'winds up' | 'lands it' | 'other turns';
const cost = new Map<string, Record<Kind, number[]>>();
const chapterOf = new Map<string, number>();
const wins = new Map<string, boolean[]>();

for (const classId of process.env.CLASSES?.split(',') as typeof CLASSES ?? CLASSES) {
  const subs = getClass(classId).subclasses;
  for (let i = 0; i < LIVES; i++) {
    const subclassId = subs[i % subs.length].id;
    const spec: SoulSpec = {
      classId,
      subclassId,
      upgrades: buyCheapestFirst({ classId, subclassId }, RENOWN),
      relics: relicsForSlots(classId, 5, i),
      chaptersCleared: 6,
    };
    installSoul(spec);
    const life = liveLife(spec, {
      seed: 400_000 + i,
      fullChain: true,
      onMonsterTurn: ({ actor, chapter, before, after }) => {
        const def = getMonster(actor.instance.defId);
        if (actor.instance.rank !== 'boss' || !def.actions.concat(def.phases?.flatMap((p) => p.addActions ?? []) ?? []).some((a) => a.telegraph)) return;
        chapterOf.set(def.id, chapter);
        const now = after.state.combatants.find((c) => c.id === actor.id);
        const charging = now?.kind === 'monster' && !!now.instance.pendingTelegraph;
        const kind: Kind = actor.instance.pendingTelegraph ? 'lands it' : charging ? 'winds up' : 'other turns';
        const lost = before.character.hp.current + before.character.hp.temp - after.character.hp.current - after.character.hp.temp;
        const row = cost.get(def.id) ?? { 'winds up': [], 'lands it': [], 'other turns': [] };
        row[kind].push((100 * lost) / before.character.hp.max);
        cost.set(def.id, row);
      },
    });
    for (const f of life.fights) if (f.kind === 'boss') wins.set(f.foes, [...(wins.get(f.foes) ?? []), f.won]);
  }
}

console.log(`Boss turns, ${LIVES} lives per class, ${RENOWN} renown and 5 relics. Percent of the hero's maximum HP lost per turn.\n`);
console.log(
  table(
    ['chapter', 'boss', 'win %', 'winds up', 'lands it', 'other turns', 'wind-ups landed'],
    [...cost]
      .sort((a, b) => chapterOf.get(a[0])! - chapterOf.get(b[0])!)
      .map(([id, r]) => {
        const w = wins.get(id) ?? [];
        return [chapterOf.get(id)!, id, share(w.filter(Boolean).length, w.length), ...(['winds up', 'lands it', 'other turns'] as Kind[]).map((k) => avg(r[k]).toFixed(1)), r['lands it'].length];
      }),
  ),
);
