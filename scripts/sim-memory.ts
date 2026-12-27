/**
 * Do choices change a run? Lives the same souls and seeds three ways (kind, greedy
 * and at random) and counts what each way of behaving brought back later: favours
 * called in, grudges met, merchants' rumours, sequel events, and how far it got.
 *
 *   npx tsx scripts/sim-memory.ts [lives per manner and class] [seed] [renown]
 */
import { listSequels } from '../src/content/events';
import { getBond } from '../src/content/bonds';
import type { ClassId } from '../src/schemas/ids';
import { useDelveStore } from '../src/stores/delveStore';
import { useSettingsStore } from '../src/stores/settingsStore';
import { getClass } from '../src/content/classes';
import { avg, buyCheapestFirst, installSoul, liveLife, relicsForSlots, share, table, type LifeOptions, type SoulSpec } from './sim-live';

const LIVES = Number(process.argv[2] ?? 40);
const SEED = Number(process.argv[3] ?? 1);
/** What the soul has spent in the Grove: 350 is a middling soul, 1200 a strong one. */
const RENOWN = Number(process.argv[4] ?? 1200);
const CLASSES = (process.env.CLASSES?.split(',') ?? ['fighter', 'wizard', 'rogue', 'druid']) as ClassId[];
const sequels = new Set(listSequels().map((e) => e.id));
useSettingsStore.setState({ locale: 'en' });

const rows: (string | number)[][] = [];
for (const manners of ['kind', 'greedy', undefined] as LifeOptions['manners'][]) {
  const seen = { friends: [] as number[], called: [] as number[], foes: [] as number[], met: [] as number[], sequels: [] as number[], rooms: [] as number[], gold: [] as number[] };
  let cleared = 0;
  let killedByGrudge = 0;
  let touched = 0;
  for (const classId of CLASSES) {
    for (let i = 0; i < LIVES; i++) {
      let last: ReturnType<typeof useDelveStore.getState>['delve'] = null;
      const off = useDelveStore.subscribe((s) => { if (s.delve) last = s.delve; });
      const subs = getClass(classId).subclasses;
      const subclassId = subs[i % subs.length].id;
      const spec: SoulSpec = { classId, subclassId, upgrades: buyCheapestFirst({ classId, subclassId }, RENOWN), relics: relicsForSlots(classId, RENOWN >= 1000 ? 3 : 0, i), chaptersCleared: RENOWN >= 1000 ? 6 : 3 };
      installSoul(spec);
      const life = liveLife(spec, { seed: SEED * 1000 + i, manners, fullChain: true });
      off();
      const bonds = last!.bonds ?? [];
      const friends = bonds.filter((b) => b.as === 'friend' && getBond(b.who).friend);
      const foes = bonds.filter((b) => b.as === 'foe');
      seen.friends.push(friends.length);
      seen.called.push(friends.filter((b) => b.settled).length);
      seen.foes.push(foes.length);
      seen.met.push(foes.filter((b) => b.settled).length);
      const met = last!.rooms.filter((r) => last!.visitedRoomIds?.includes(r.id) && sequels.has(r.eventTemplateId ?? '')).length;
      seen.sequels.push(met);
      seen.rooms.push(life.rooms);
      seen.gold.push(life.goldEarned);
      if (bonds.length > 0 || met > 0) touched++;
      if (life.cleared) cleared++;
      else if (last!.grudgeFaced === last!.currentRoomId) killedByGrudge++;
    }
  }
  const n = LIVES * CLASSES.length;
  rows.push([manners ?? 'random', share(touched, n), ...[seen.friends, seen.called, seen.foes, seen.met, seen.sequels].map((x) => avg(x).toFixed(2)), avg(seen.rooms).toFixed(1), Math.round(avg(seen.gold)), share(cleared, n), share(killedByGrudge, n)]);
}
console.log(table(['manners', '% lives with a bond', 'favours', 'called', 'grudges', 'met', 'sequels', 'rooms', 'gold', '% cleared', '% died to a grudge'], rows));
