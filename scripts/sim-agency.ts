/**
 * How much the player matters. Fights met in real runs are replayed by three players:
 *   attack   one plain attack a turn, random target, nothing else
 *   auto     the in-game Auto-Battle
 *   thinker  tries every legal move ahead of time (a few short playouts each) and takes the best
 * If the thinker doesn't clearly beat auto, playing by hand is pointless. If auto doesn't
 * clearly beat attack, the other buttons are decoration.
 *
 *   CLASSES=fighter TIER=mid FIGHTS=24 npx tsx scripts/sim-agency.ts
 */
import { setActiveRoller } from '../src/engine/dice';
import { getClass } from '../src/content/classes';
import { CLASSES, avg, buyCheapestFirst, fight, installSoul, liveLife, setHero, table, type FightSetup, type Player } from './sim-live';
import { slotsLeft, thinker, type Decision } from './thinker';
import { useCharacterStore } from '../src/stores/characterStore';
import type { ClassId } from '../src/schemas/ids';

const FIGHTS = Number(process.env.FIGHTS ?? 24);
const PLAYOUTS = Number(process.env.PLAYOUTS ?? 8);
const RENOWN = { bare: 0, mid: 350, full: 1200 }[process.env.TIER ?? 'mid'] ?? 0;
const classes = (process.env.CLASSES?.split(',') ?? CLASSES) as ClassId[];
const decisions: Decision[] = [];

const rows: (string | number)[][] = [];
for (const classId of classes) {
  const pool: FightSetup[] = [];
  const subs = getClass(classId).subclasses;
  for (let life = 0; pool.length < FIGHTS * 6 && life < 60; life++) {
    const spec = { classId, subclassId: subs[life % subs.length]?.id };
    installSoul({ ...spec, upgrades: buyCheapestFirst(spec, RENOWN) });
    liveLife({ ...spec, upgrades: buyCheapestFirst(spec, RENOWN) }, { seed: 900 + life, onFight: (s) => pool.push(s) });
  }
  // The hard ones say the most, so half are bosses and elites.
  const hard = pool.filter((f) => f.at.kind !== 'combat');
  const easy = pool.filter((f) => f.at.kind === 'combat');
  const every = <T,>(xs: T[], n: number) => xs.filter((_, i) => i % Math.max(1, Math.floor(xs.length / n)) === 0).slice(0, n);
  const chosen = [...every(hard, FIGHTS / 2), ...every(easy, FIGHTS / 2)];
  const run = (player: Player, times: number) =>
    chosen.flatMap((f, i) =>
      Array.from({ length: times }, (_, k) => {
        setActiveRoller(`agency-${i}-${k}`);
        setHero(f.hero);
        const rec = fight(f.monsters, f.at, { player });
        const after = useCharacterStore.getState().character!;
        return { ...rec, level: f.hero.level, items: f.hero.inventory.length - after.inventory.length, slots: slotsLeft(f.hero) - slotsLeft(after) };
      }),
    );
  decisions.length = 0;
  const attack = run('careless', 12);
  const auto = run('bot', 12);
  const think = run(thinker(PLAYOUTS, decisions), 2);
  const bands: [string, number, number][] = [['1-2', 1, 2], ['3-5', 3, 5], ['6+', 6, 20]];
  for (const [band, from, to] of bands) {
    const inBand = (x: { level: number }) => x.level >= from && x.level <= to;
    const [a, b, t] = [attack, auto, think].map((rs) => rs.filter(inBand));
    const ds = decisions.filter(inBand);
    if (t.length === 0 || ds.length === 0) continue;
    const won = (rs: typeof auto) => Math.round(100 * avg(rs.map((r) => +r.won)));
    const hp = (rs: typeof auto) => Math.round(avg(rs.map((r) => 100 * Math.max(0, r.hpOut) - 100 * r.hpIn)));
    const spent = (rs: typeof auto) => `${avg(rs.map((r) => r.items)).toFixed(1)}/${avg(rs.map((r) => r.slots)).toFixed(1)}`;
    const pct = (f: (d: Decision) => boolean, of = ds) => (of.length === 0 ? '-' : `${Math.round((100 * of.filter(f).length) / of.length)}%`);
    // Guard costs the action, so only the choices that spend it count.
    const main = ds.filter((d) => ['attack', 'cast', 'guard'].includes(d.kind));
    rows.push([classId, band, t.length / 2, `${won(a)}/${won(b)}/${won(t)}`, `${hp(a)}/${hp(b)}/${hp(t)}`, spent(b), spent(t), avg(t.map((r) => r.rounds)).toFixed(1), avg(ds.map((d) => d.options)).toFixed(1), pct((d) => !d.sameAsAuto), pct((d) => d.kind === 'attack'), pct((d) => d.threat), pct((d) => d.lands), pct((d) => d.kind === 'guard', main.filter((d) => d.lands)), pct((d) => d.kind === 'guard', main.filter((d) => !d.lands))]);
  }
}
console.log(table(['class', 'level', 'fights', 'wins % attack/auto/thinker', 'HP change %', 'auto items/slots', 'thinker items/slots', 'rounds', 'moves', 'differs from auto', 'attack is best', 'under a wind-up', 'blow lands next', 'guards it', 'guards nothing'], rows));
