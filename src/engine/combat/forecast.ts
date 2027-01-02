import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import type { RollAdvantage, RollResult } from '../../types/dice';
import { parseDiceExpression, type DiceRoller } from '../dice';
import { attackWeaponId, playerAttack } from './attack/playerAttack';
import { rehearse, rehearseWith } from './rehearsal';
import { clawsAfter } from './powers/claws';
import { castAlone } from './spells/dispatch';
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

interface LoadedDice extends DiceRoller {
  /** One entry for each d20 rolled so far. */
  asked: RollAdvantage[];
}

/** `spell`: how the spell left things by itself, and the d20s it took. Claws may have come after it. */
type Act = (roller: LoadedDice) => { state: CombatState; verdict?: CastResult['verdict']; spell?: { state: CombatState; d20s: number; crit?: boolean } } | null;

/** Dice that fall as told. Every d20 shows the next of `faces`; the rest all come up lowest or highest. `later`: highest from the second d20 on. */
function loadedDice(faces: number[], high: boolean | 'later'): LoadedDice {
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
      const rolls = Array.from({ length: expr.count }, () => ((high === 'later' ? asked.length > 1 : high) ? expr.die : 1));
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

interface Suffered {
  /** How much of a hold the action leaves on the foe. */
  hold: number;
  damage: Range;
  left: Range;
}

interface Outcome extends Suffered {
  weight: number;
  /** Null when the engine doesn't say, and it has to be read from what happened. */
  landed: boolean | null;
  crit: boolean;
  spellCrit: boolean;
  /** Without the claws that came after a spell. Whether it landed is read from here. */
  own: Suffered;
  /** Whether those claws hit, when there were any. */
  claws?: boolean;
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

  const play = (faces: number[], high: boolean | 'later') => {
    const dice = loadedDice(faces, high);
    rehearseWith(high ? 'best' : 'worst');
    const result = act(dice);
    if (!result) return null;
    const { state, verdict, spell } = result;
    const fresh = state.lastAttack && state.lastAttack.id !== before.lastAttack?.id;
    const swings = !fresh || spell ? [] : state.attackEvents && state.attackEvents !== before.attackEvents && state.attackEvents.length > 1 ? state.attackEvents : [state.lastAttack!];
    const claws = spell && fresh ? state.lastAttack : undefined;
    const alone = spell?.state ?? state;
    const cast = alone.spellEffectEvent && alone.spellEffectEvent.id !== before.spellEffectEvent?.id ? alone.spellEffectEvent : undefined;
    /** What each swing at this foe did. Once it's dead the next one goes for somebody else. */
    const blows = swings.filter((s) => s.targetName === swings[0].targetName).map((s) => s.damageDealt ?? 0);
    const told = blows.reduce((a, b) => a + b, 0) || (cast?.targetId === targetId ? (cast.damage ?? 0) : 0);
    const own = { damage: Math.max(told, health(before) - health(alone)), left: current(alone), hold: holdOn(alone) };
    // Claws that found this foe already dead went for another one.
    const clawed = claws && own.left > 0 ? Math.max(claws.damageDealt ?? 0, health(alone) - health(state)) : 0;
    return {
      asked: dice.asked,
      blows,
      d20s: spell?.d20s ?? dice.asked.length,
      attacked: swings.length > 0 || verdict?.attack === true,
      landed: swings.length > 0 ? swings[0].hit : verdict ? verdict.landed : cast?.outcome ? cast.outcome === 'landed' : null,
      // A crit of the spell itself always means that it landed.
      spellCrit: spell?.crit === true,
      crit: swings.some((s) => s.crit) || verdict?.crit === true || spell?.crit === true || claws?.crit === true,
      damage: own.damage + clawed,
      left: current(state),
      hold: holdOn(state),
      own,
      claws: claws?.hit,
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
      // The strongest first blow kills, so the second goes elsewhere. One that leaves the foe at 1 HP and the strongest second one do more.
      if (high.blows.length < low.blows.length) {
        const [, ...rest] = play(path, 'later')!.blows;
        const most = Math.min(high.blows[0], health(before) - 1) + rest.reduce((a, b) => a + b, 0);
        high.damage = Math.max(high.damage, most);
        high.own.damage = Math.max(high.own.damage, most);
      }
      const between = (a: { damage: number; left: number; hold: number }, b: typeof a): Suffered => ({ hold: a.hold, damage: [a.damage, b.damage], left: [b.left, a.left] });
      const outcome = { landed: low.landed, spellCrit: low.spellCrit, crit: low.crit, claws: low.claws, ...between(low, high), own: between(low.own, high.own) };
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
  if (!first.attacked && first.landed === null && first.d20s > 1) {
    const plain = Array.from({ length: 20 }, (_, i) => i + 1).find((face) => !play(Array<number>(40).fill(face), true)!.spellCrit) ?? 20;
    const all = [plain, 20].flatMap((face) =>
      [false, true].flatMap((high) => {
        const parts = play(Array<number>(40).fill(face), high)!;
        if (parts.claws === undefined) return [parts];
        return Array.from({ length: 20 }, (_, i) => play([...Array<number>(parts.d20s).fill(face), i + 1], high)!).filter((r) => !r.crit);
      }),
    );
    const suffered: Suffered = { hold: 0, damage: span(all.map((r) => [r.damage, r.damage])), left: span(all.map((r) => [r.left, r.left])) };
    return { list: [{ weight: 1, landed: true, crit: false, spellCrit: false, ...suffered, own: suffered }], kind: 'many' };
  }
  if (!explore([], 1)) return null;
  return { list, kind: first.d20s === 0 ? 'sure' : attacked ? 'roll' : 'save' };
}

const span = (ranges: Range[]): Range => (ranges.length ? [Math.min(...ranges.map((r) => r[0])), Math.max(...ranges.map((r) => r[1]))] : [0, 0]);
const total = (list: Outcome[]) => Math.min(1, list.reduce((sum, o) => sum + o.weight, 0));

function forecast(act: Act, state: CombatState, targetId: string): Forecast | null {
  const seen = rehearse(() => outcomes(act, state, targetId));
  if (!seen) return null;
  let { list, kind } = seen;
  const ordinary = list.some((o) => !o.spellCrit) ? list.filter((o) => !o.spellCrit) : list;
  const best = ordinary.map((o) => ({ ...o.own, landed: o.landed })).sort((a, b) => a.left[0] + a.left[1] - b.left[0] - b.left[1] || b.damage[1] - a.damage[1] || b.hold - a.hold)[0];
  if (best.damage[1] === 0 && best.hold === 0 && best.landed === null) {
    // A spell that does nothing to this foe. Its claws still might.
    if (list.every((o) => o.claws === undefined)) return null;
    list = list.map((o) => ({ ...o, landed: o.claws === true }));
    kind = 'roll';
  }
  const landed = list.filter((o) => o.spellCrit || (o.landed ?? (o.own.left[1] === best.left[1] && o.own.damage[1] === best.damage[1] && o.own.hold === best.hold)));
  if (landed.length === 0) return null;
  const crits = landed.filter((o) => o.crit);
  const plain = crits.length < landed.length ? landed.filter((o) => !o.crit) : landed;
  const missed = list.filter((o) => !landed.includes(o) && !(o.claws && o.crit));
  const chance = total(landed);
  return {
    kind: kind === 'save' && landed.length === list.length ? 'sure' : kind,
    chance,
    damage: span(plain.map((o) => o.damage)),
    otherwise: span(missed.map((o) => o.damage)),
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
      const ctx = { roller, character, state, spellId, targetId };
      const alone = castAlone(ctx);
      if (!alone.cast) return null;
      const spell = { state: alone.state, d20s: roller.asked.length, crit: alone.crit };
      return { ...clawsAfter(ctx, alone), spell };
    },
    state,
    targetId,
  );
}
