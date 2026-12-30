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
import { createDiceRoller, getActiveRoller, setActiveRoller, setActiveRollerFromState } from '../src/engine/dice';
import { applyPlannedAction, chooseCombatAction, runAutoTurn, type PlannedAction } from '../src/engine/combat/actionPolicy';
import { liveMonstersOf } from '../src/engine/combat/targets';
import { monsterAttack } from '../src/engine/combat/attack/monsterAttack';
import { canCastSpell } from '../src/engine/combat/spells';
import { endTurn, isPlayerTurn } from '../src/engine/combat/turn';
import { getClass } from '../src/content/classes';
import { getItem } from '../src/content/items';
import { CLASSES, avg, buyCheapestFirst, fight, installSoul, liveLife, setHero, table, type FightSetup, type Player } from './sim-live';
import { useCharacterStore } from '../src/stores/characterStore';
import type { ClassId } from '../src/schemas/ids';
import type { Character } from '../src/types/character';
import type { CombatState } from '../src/types/combat';

type Moment = { state: CombatState; character: Character };

const FIGHTS = Number(process.env.FIGHTS ?? 24);
const PLAYOUTS = Number(process.env.PLAYOUTS ?? 8);
const HORIZON = 5;
const RENOWN = { bare: 0, mid: 350, full: 1200 }[process.env.TIER ?? 'mid'] ?? 0;
const classes = (process.env.CLASSES?.split(',') ?? CLASSES) as ClassId[];
const SONGS = ['song-of-spite', 'song-of-steel', 'leaden-dirge', 'quickstep-reel'] as const;

const slotsLeft = (c: Character) => Object.values(c.resources.spellSlots ?? {}).reduce((a: number, b) => a + Number(b), 0);
const foeHp = (s: CombatState) => liveMonstersOf(s).reduce((a, m) => a + m.instance.hp.current, 0);

function moves({ state, character }: Moment): PlannedAction[] {
  const foes = [...liveMonstersOf(state)].sort((a, b) => a.instance.hp.current - b.instance.hp.current);
  const ids = [...new Set([foes[0]?.id, foes.at(-1)?.id, foes[1]?.id])].filter(Boolean) as string[];
  const list: PlannedAction[] = [];
  if (!character.actionEconomy.actionUsed) for (const targetId of ids) list.push({ kind: 'attack', targetId });
  for (const spellId of character.resources.knownSpells ?? []) {
    if (canCastSpell(character, spellId).ok) for (const targetId of ids) list.push({ kind: 'cast', spellId, targetId });
  }
  for (const kind of ['guard', 'second-wind', 'action-surge', 'rage', 'martial-offense', 'martial-defense', 'martial-disrupt', 'wild-shape', 'flurry-of-blows', 'elemental-burst', 'patient-defense', 'stunning-strike', 'lay-on-hands', 'divine-smite'] as const) list.push({ kind });
  for (const choice of ['quick-strike', 'hide', 'feint', 'steel'] as const) list.push({ kind: 'cunning-action', choice });
  for (const targetId of ids) list.push({ kind: 'hunters-mark', targetId });
  if (character.classId === 'bard') for (const songId of SONGS) list.push({ kind: 'bard-song', songId });
  const seen = new Set<string>();
  character.inventory.forEach((ref, inventoryIndex) => {
    if (seen.has(ref.itemId) || getItem(ref.itemId).kind !== 'consumable') return;
    seen.add(ref.itemId);
    list.push({ kind: 'item', inventoryIndex });
  });
  return list;
}

/** Plays on with auto for a few rounds and says how good that looks: 1 or more is a win. */
function playout(from: Moment, seed: string, startFoeHp: number): number {
  const roller = createDiceRoller(seed);
  setActiveRoller(seed);
  let { state, character } = from;
  const last = state.round + HORIZON;
  while (state.status === 'active' && state.round <= last) {
    const r = isPlayerTurn(state)
      ? runAutoTurn(roller, state, character)
      : monsterAttack({ roller, character, state }, state.turnOrder[state.currentTurnIndex]);
    ({ state, character } = r);
    if (state.status !== 'active') break;
    ({ state, character } = endTurn(state, character));
  }
  const hp = Math.max(0, character.hp.current) / character.hp.max;
  const kept = 0.012 * slotsLeft(character) + 0.03 * character.inventory.length;
  if (state.status === 'player-victory') return 1 + 0.7 * hp + kept;
  const foes = foeHp(state) / Math.max(1, startFoeHp);
  return state.status === 'active' ? 0.5 + 0.4 * hp - 0.4 * foes + kept : -0.2 * foes;
}

interface Decision {
  options: number;
  /** What the second different idea would have cost. */
  gap: number;
  sameAsAuto: boolean;
  level: number;
  /** A foe is winding up a charged blow, or about to land it. */
  threat: boolean;
  /** The charged blow lands before the next turn. */
  lands: boolean;
  kind: string;
}
const decisions: Decision[] = [];
let plays = 0;

const thinker: Player = (state, character) => {
  let now: Moment = { state, character };
  for (let step = 0; step < 8 && now.state.status === 'active'; step++) {
    const real = getActiveRoller();
    const saved = real.serialize();
    const auto = chooseCombatAction(now.state, now.character);
    const key = JSON.stringify(auto);
    const list = moves(now).filter((m) => JSON.stringify(m) !== key);
    const startFoes = foeHp(now.state);
    plays++;
    const score = (action: PlannedAction): number | null => {
      let sum = 0;
      for (let k = 0; k < PLAYOUTS; k++) {
        const seed = `p-${plays}-${k}`;
        setActiveRoller(seed);
        const next = applyPlannedAction({ roller: createDiceRoller(seed), ...now }, action);
        if (action.kind !== 'end-turn' && next.state === now.state && next.character === now.character) return null;
        sum += playout(next, `${seed}-on`, startFoes);
      }
      return sum / PLAYOUTS;
    };
    const base = score(auto) ?? -1;
    const scored = [{ action: auto, value: base }];
    for (const action of list) {
      const value = score(action);
      if (value !== null) scored.push({ action, value });
    }
    setActiveRollerFromState(saved);
    scored.sort((a, b) => b.value - a.value);
    // Playouts are noisy: leave auto's plan only for a clear gain.
    const pick = scored[0].value > base + 0.03 ? scored[0] : scored.find((s) => s.action === auto)!;
    if (scored.length > 1) {
      const other = scored.find((s) => s.action.kind !== pick.action.kind || JSON.stringify(s.action) !== JSON.stringify(pick.action))!;
      decisions.push({ options: scored.length, gap: pick.value - other.value, sameAsAuto: pick.action === auto, level: now.character.level, threat: liveMonstersOf(now.state).some((m) => m.instance.intent?.kind === 'windup'), lands: liveMonstersOf(now.state).some((m) => m.instance.intent?.imminent), kind: pick.action.kind });
    }
    if (pick.action.kind === 'end-turn') break;
    const next = applyPlannedAction({ roller: getActiveRoller(), ...now }, pick.action);
    if (next.state === now.state && next.character === now.character) break;
    now = next;
  }
  return now;
};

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
  const think = run(thinker, 2);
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
