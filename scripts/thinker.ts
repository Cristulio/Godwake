/**
 * A player who tries every legal move ahead of time (a few short playouts each) and takes the
 * best. The closest thing here to somebody good playing by hand: sim-agency gives it single
 * fights, sim-skill whole lives.
 */
import { createDiceRoller, getActiveRoller, setActiveRoller, setActiveRollerFromState } from '../src/engine/dice';
import { applyPlannedAction, chooseCombatAction, runAutoTurn, type PlannedAction } from '../src/engine/combat/actionPolicy';
import { liveMonstersOf } from '../src/engine/combat/targets';
import { monsterAttack } from '../src/engine/combat/attack/monsterAttack';
import { canCastSpell } from '../src/engine/combat/spells';
import { endTurn, isPlayerTurn } from '../src/engine/combat/turn';
import { getItem } from '../src/content/items';
import type { Character } from '../src/types/character';
import type { CombatState } from '../src/types/combat';
import type { Player } from './sim-live';

type Moment = { state: CombatState; character: Character };
const HORIZON = 5;
const SONGS = ['song-of-spite', 'song-of-steel', 'leaden-dirge', 'quickstep-reel'] as const;

export const slotsLeft = (c: Character) => Object.values(c.resources.spellSlots ?? {}).reduce((a: number, b) => a + Number(b), 0);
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

/**
 * What only comes back at a rest, or never, next to HP (all of it is worth 0.7). Without this the
 * thinker burned a potion to win a won fight a little better, and did worse than Auto over a whole life.
 */
function worthKept(c: Character): number {
  const r = c.resources;
  return 0.015 * slotsLeft(c) + 0.15 * c.inventory.filter((ref) => getItem(ref.itemId).kind === 'consumable').length + 0.07 * (Number(r.secondWindAvailable ?? false) + (r.actionSurgeRemaining ?? 0) + (r.rageChargesRemaining ?? 0)) + 0.01 * (r.kiPointsRemaining ?? 0) + (0.5 * (r.layOnHandsRemaining ?? 0)) / c.hp.max;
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
  const kept = worthKept(character);
  if (state.status === 'player-victory') return 1 + 0.7 * hp + kept;
  const foes = foeHp(state) / Math.max(1, startFoeHp);
  return state.status === 'active' ? 0.5 + 0.4 * hp - 0.4 * foes + kept : -0.2 * foes;
}

export interface Decision {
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
let plays = 0;

export const thinker = (PLAYOUTS: number, decisions: Decision[] = []): Player => (state, character) => {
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
