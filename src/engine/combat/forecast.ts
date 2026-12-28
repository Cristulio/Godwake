import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import type { RollAdvantage, RollResult } from '../../types/dice';
import { parseDiceExpression, type DiceRoller } from '../dice';
import { attackWeaponId, playerAttack } from './attack/playerAttack';
import { rehearse } from './rehearsal';
import { castSpell } from './spells';
import type { CastResult } from './spells/helpers';

type Range = [low: number, high: number];

/** What would happen to a foe if the hero acted on it now. */
export interface Forecast {
  /** `roll`: the hero rolls to hit. `save`: the foe rolls to resist. `sure`: it can't be avoided. `many`: several parts, each with its own roll. */
  kind: 'roll' | 'save' | 'sure' | 'many';
  /** How likely it is to land in full, from 0 to 1. With two weapons, the main hand's. Always 1 when there are many parts. */
  chance: number;
  /** Damage when it lands, critical hits left out. */
  damage: Range;
  /** Damage when it doesn't: nothing, half after a save, or whatever the off hand does. */
  otherwise: Range;
  crit?: { chance: number; damage: Range };
  /** Health the foe is left with after a blow that lands, critical hits left out. */
  left: Range;
}

type Act = (roller: DiceRoller) => { state: CombatState; verdict?: CastResult['verdict'] } | null;

/** Dice that fall as told. Every d20 shows the next of `faces`; the rest all come up lowest or highest. */
function loadedDice(faces: number[], high: boolean): DiceRoller & { asked: RollAdvantage[] } {
  const asked: RollAdvantage[] = [];
  const d20 = (advantage: RollAdvantage = 'normal', modifier = 0): RollResult => {
    const face = faces[asked.length] ?? 10;
    asked.push(advantage);
    return {
      expression: { count: 1, die: 20, modifier },
      rolls: [face],
      modifier,
      total: face + modifier,
      natural20: face === 20,
      natural1: face === 1,
      advantage,
    };
  };
  return {
    asked,
    d20,
    roll(expression, advantage) {
      const expr = typeof expression === 'string' ? parseDiceExpression(expression) : expression;
      if (expr.die === 20 && expr.count === 1) return d20(advantage, expr.modifier);
      const rolls = Array.from({ length: expr.count }, () => (high ? expr.die : 1));
      return { expression: expr, rolls, modifier: expr.modifier, total: rolls.reduce((a, b) => a + b, 0) + expr.modifier, natural20: false, natural1: false, advantage: 'normal' };
    },
    serialize: () => ({ state: 0 }),
  };
}

/** How often a d20 shows `face`, keeping the better or the worse of two when it has to. */
function odds(face: number, advantage: RollAdvantage): number {
  if (advantage === 'advantage') return (2 * face - 1) / 400;
  if (advantage === 'disadvantage') return (41 - 2 * face) / 400;
  return 1 / 20;
}

interface Outcome {
  weight: number;
  /** Null when the engine doesn't say, and it has to be read from what happened. */
  landed: boolean | null;
  /** How much of a hold the action leaves on the foe. */
  hold: number;
  crit: boolean;
  damage: Range;
  left: Range;
}

/** Later d20s hardly ever change the damage, and each one multiplies the work. */
const DEPTH = 3;

/** Plays the action through every way its d20s can fall and gathers what the target suffers. */
function outcomes(act: Act, before: CombatState, targetId: string): { list: Outcome[]; kind: Forecast['kind'] } | null {
  const target = (state: CombatState) => state.combatants.find((c) => c.id === targetId);
  const health = (state: CombatState) => {
    const c = target(state);
    return c?.kind === 'monster' ? Math.max(0, c.instance.hp.current) + c.instance.hp.temp : 0;
  };
  const current = (state: CombatState) => {
    const c = target(state);
    return c?.kind === 'monster' ? Math.max(0, c.instance.hp.current) : 0;
  };
  const holdOn = (state: CombatState) => {
    const c = target(state);
    return c?.kind === 'monster' ? c.instance.conditions.length + (c.instance.staggeredTurns ?? 0) : 0;
  };
  const start = target(before);
  if (start?.kind !== 'monster') return null;

  const play = (faces: number[], high: boolean) => {
    const dice = loadedDice(faces, high);
    const result = act(dice);
    if (!result) return null;
    const { state, verdict } = result;
    const fresh = state.lastAttack && state.lastAttack.id !== before.lastAttack?.id;
    const swings = !fresh ? [] : state.attackEvents && state.attackEvents !== before.attackEvents && state.attackEvents.length > 1 ? state.attackEvents : [state.lastAttack!];
    const cast = state.spellEffectEvent && state.spellEffectEvent.id !== before.spellEffectEvent?.id ? state.spellEffectEvent : undefined;
    const told = swings.filter((s) => s.targetName === swings[0].targetName).reduce((sum, s) => sum + (s.damageDealt ?? 0), 0) || (cast?.targetId === targetId ? (cast.damage ?? 0) : 0);
    return {
      asked: dice.asked,
      attacked: swings.length > 0 || verdict?.attack === true,
      landed: swings.length > 0 ? swings[0].hit : verdict ? verdict.landed : cast?.outcome ? cast.outcome === 'landed' : null,
      crit: swings.some((s) => s.crit) || verdict?.crit === true,
      damage: Math.max(told, health(before) - health(state)),
      left: current(state),
      hold: holdOn(state),
    };
  };

  const list: Outcome[] = [];
  let attacked = false;
  const explore = (faces: number[], weight: number): boolean => {
    const groups = new Map<string, { weight: number; faces: number[]; more: boolean; outcome: Omit<Outcome, 'weight'> }>();
    for (let face = 1; face <= 20; face++) {
      const path = [...faces, face];
      const low = play(path, false);
      const high = play(path, true);
      if (!low || !high) return false;
      attacked ||= low.attacked;
      const outcome = { landed: low.landed, crit: low.crit, hold: low.hold, damage: [low.damage, high.damage] as Range, left: [high.left, low.left] as Range };
      // No d20 at all: one path says everything.
      if (low.asked.length <= faces.length) {
        list.push({ weight, ...outcome });
        return true;
      }
      const share = weight * odds(face, low.asked[faces.length]);
      const key = JSON.stringify([outcome, low.asked.length]);
      const group = groups.get(key);
      if (group) group.weight += share;
      else groups.set(key, { weight: share, faces: path, more: low.asked.length > path.length && path.length < DEPTH, outcome });
    }
    for (const g of groups.values()) {
      if (!g.more) list.push({ weight: g.weight, ...g.outcome });
      else if (!explore(g.faces, g.weight)) return false;
    }
    return true;
  };
  const first = play([], false);
  if (!first) return null;
  if (!first.attacked && first.landed === null && first.asked.length > 1) {
    const all = [1, 20].flatMap((face) => [false, true].map((high) => play(Array<number>(40).fill(face), high)!));
    return {
      list: [{ weight: 1, landed: true, crit: false, hold: 0, damage: span(all.map((r) => [r.damage, r.damage])), left: span(all.map((r) => [r.left, r.left])) }],
      kind: 'many',
    };
  }
  if (!explore([], 1)) return null;
  return { list, kind: first.asked.length === 0 ? 'sure' : attacked ? 'roll' : 'save' };
}

const span = (ranges: Range[]): Range => (ranges.length ? [Math.min(...ranges.map((r) => r[0])), Math.max(...ranges.map((r) => r[1]))] : [0, 0]);
const total = (list: Outcome[]) => Math.min(1, list.reduce((sum, o) => sum + o.weight, 0));

function forecast(act: Act, state: CombatState, targetId: string): Forecast | null {
  const seen = rehearse(() => outcomes(act, state, targetId));
  if (!seen) return null;
  const { list, kind } = seen;
  const best = [...list].sort((a, b) => a.left[0] + a.left[1] - b.left[0] - b.left[1] || b.damage[1] - a.damage[1] || b.hold - a.hold)[0];
  const landed = list.filter((o) => o.landed ?? (o.left[1] === best.left[1] && o.damage[1] === best.damage[1] && o.hold === best.hold));
  if (landed.length === 0 || (best.damage[1] === 0 && best.hold === 0 && best.landed === null)) return null;
  const crits = landed.filter((o) => o.crit);
  const plain = crits.length < landed.length ? landed.filter((o) => !o.crit) : landed;
  const chance = total(landed);
  return {
    kind: kind === 'save' && landed.length === list.length ? 'sure' : kind,
    chance,
    damage: span(plain.map((o) => o.damage)),
    otherwise: span(list.filter((o) => !landed.includes(o)).map((o) => o.damage)),
    crit: crits.length > 0 ? { chance: total(crits), damage: span(crits.map((o) => o.damage)) } : undefined,
    left: span(plain.map((o) => o.left)),
  };
}

/** The hero's next swing at this foe. Null when there is no swing to make. */
export function forecastAttack(character: Character, state: CombatState, targetId: string): Forecast | null {
  const weapon = attackWeaponId(character);
  if (!weapon || state.status !== 'active') return null;
  return forecast(
    (roller) => {
      const result = playerAttack({ roller, character, state }, targetId, weapon);
      return result.state === state ? null : result;
    },
    state,
    targetId,
  );
}

/** This spell, cast at this foe. Null when it can't be cast. */
export function forecastSpell(character: Character, state: CombatState, spellId: string, targetId: string): Forecast | null {
  if (state.status !== 'active') return null;
  return forecast(
    (roller) => {
      const result = castSpell({ roller, character, state, spellId, targetId });
      return result.cast ? result : null;
    },
    state,
    targetId,
  );
}
