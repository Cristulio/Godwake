import { isBlessing } from '../content/blessings';
import { isGift } from '../content/gifts';
import { POWER_GEAR } from '../content/items/powers';
import { giveBlessing } from '../engine/character/blessings';
import { takeGift } from '../engine/character/gifts';
import type { ClassId } from '../schemas/ids';
import type { Character } from '../types/character';
import type { RollAdvantage, RollResult } from '../types/dice';
import type { CombatState, MonsterInstance } from '../types/combat';
import { attackWeaponId, playerAttack } from '../engine/combat/attack/playerAttack';
import { monsterAttack } from '../engine/combat/attack/monsterAttack';
import { castSpell } from '../engine/combat/spells';
import { currentCombatantId, endTurn } from '../engine/combat/turn';
import { parseDiceExpression, setActiveRoller, type DiceRoller } from '../engine/dice';
import { hasPower, SLOT_OF, type Power } from '../engine/items/worn';
import { foes, makeHero, openFight, patchFoe } from './fight';

export interface Moment {
  state: CombatState;
  character: Character;
}

/** Puts things on: gear by item id, relics by theirs, and blessings and gifts as if they had just been given. No questions about who can wear what. */
export function dress(hero: Character, ...ids: string[]): Character {
  let worn = hero;
  for (const id of ids) {
    if (isBlessing(id) || isGift(id)) {
      worn = isGift(id) ? takeGift(worn, id) : giveBlessing(worn, id);
      continue;
    }
    const gear = POWER_GEAR.get(id);
    worn = gear
      ? { ...worn, equipped: { ...worn.equipped, [SLOT_OF[gear.place]]: { itemId: id } } }
      : { ...worn, powerRelics: [...(worn.powerRelics ?? []), id] };
    if (!gear && !hasPower(worn, id as Power)) throw new Error(`nothing is called ${id}`);
  }
  return worn;
}

export const wholeSet = (set: string, pieces = 3): string[] => [`${set}-head`, `${set}-body`, `${set}-boots`].slice(0, pieces);

/** Dice that fall as told. Every d20 shows the next of `d20s`, and the last one stays; other dice show their highest face, or their lowest. */
export function dice(d20s: number | number[], other: 'high' | 'low' = 'high'): DiceRoller {
  const faces = Array.isArray(d20s) ? [...d20s] : [d20s];
  const d20 = (advantage: RollAdvantage = 'normal', modifier = 0): RollResult => {
    const next = () => (faces.length > 1 ? faces.shift()! : faces[0]);
    const first = next(), second = advantage === 'normal' ? first : next();
    const face = advantage === 'advantage' ? Math.max(first, second) : Math.min(first, second);
    return { expression: { count: 1, die: 20, modifier }, rolls: [face], modifier, total: face + modifier, natural20: face === 20, natural1: face === 1, advantage };
  };
  return {
    d20,
    roll(expression, advantage) {
      const expr = typeof expression === 'string' ? parseDiceExpression(expression) : expression;
      if (expr.die === 20 && expr.count === 1) return d20(advantage, expr.modifier);
      const rolls = Array.from({ length: expr.count }, () => (other === 'high' ? expr.die : 1));
      return { expression: expr, rolls, modifier: expr.modifier, total: rolls.reduce((a, b) => a + b, 0) + expr.modifier, natural20: false, natural1: false, advantage: 'normal' };
    },
    serialize: () => ({ state: 0 }),
  };
}

/** Rolls that hit without being a crit, that miss, and that are one. */
export const HIT = 18, MISS = 2, CRIT = 20;

export const hero = (classId: ClassId, level: number, ...ids: string[]): Character => dress(makeHero(classId, level), ...ids);

export const knowing = (caster: Character, ...knownSpells: string[]): Character => ({ ...caster, resources: { ...caster.resources, knownSpells } });

/** A fight on its first turn. `hp`: what each enemy has, out of 1000 unless `full`. */
export function meet(character: Character, monsters: string[], hp: number[] = [], { full = false, shot = MISS }: { full?: boolean; shot?: number | number[] } = {}): Moment {
  setActiveRoller(1);
  const opened = openFight(character, monsters, { roller: dice(shot) });
  let { state } = opened;
  hp.forEach((n, i) => { state = patchFoe(state, i, { hp: { max: full ? n : 1000, current: n, temp: 0 } }); });
  return { state, character: opened.character };
}

export const foe = (m: Moment, index = 0): MonsterInstance => foes(m.state)[index].instance;
export const hpLeft = (m: Moment): number[] => foes(m.state).map((f) => f.instance.hp.current);

export const swing = (m: Moment, index = 0, d20s: number | number[] = HIT, other: 'high' | 'low' = 'high'): Moment =>
  playerAttack({ roller: dice(d20s, other), ...m }, foes(m.state)[index].id, attackWeaponId(m.character)!);

/** `save`: what the enemies roll to resist it, so 1 is the whole spell. */
export const cast = (m: Moment, spellId: string, index = 0, save: number | number[] = 1, other: 'high' | 'low' = 'high') =>
  castSpell({ roller: dice(save, other), ...m, spellId, targetId: foes(m.state)[index].id });

/** What this swing takes from the enemy. */
export function damageOf(m: Moment, index = 0, d20s: number | number[] = HIT): number {
  return hpLeft(m)[index] - hpLeft(swing(m, index, d20s))[index];
}

export const again = (m: Moment): Moment => ({ ...m, character: { ...m.character, actionEconomy: { actionUsed: false, bonusActionUsed: false, reactionUsed: false } }, state: { ...m.state, playerAttacksThisTurn: 0 } });

export const pass = (m: Moment): Moment => endTurn(m.state, m.character);

/** The hero's turn ends and each enemy acts with these dice, until it is the hero's turn again. Their attacks need `HIT` or `MISS`. */
export function enemiesAct(m: Moment, d20s: number | number[] = HIT, other: 'high' | 'low' = 'high'): Moment {
  const roller = dice(d20s, other);
  let now = pass(m);
  for (let i = 0; i < 50 && now.state.status === 'active' && currentCombatantId(now.state) !== 'player'; i++) {
    now = pass(monsterAttack({ roller, ...now }, currentCombatantId(now.state)));
  }
  return now;
}

/** The hero's turn ends and only the first enemy acts: the fight stops before the next turn. */
export function firstActs(m: Moment, d20s: number | number[] = HIT, other: 'high' | 'low' = 'high'): Moment {
  const now = pass(m);
  return monsterAttack({ roller: dice(d20s, other), ...now }, currentCombatantId(now.state));
}

export const atHp = (m: Moment, current: number): Moment => ({ ...m, character: { ...m.character, hp: { ...m.character.hp, current } } });
/** So much HP that a test can count what is lost. */
export const sturdy = (character: Character, max = 200): Character => ({ ...character, hp: { max, current: max, temp: 0 } });
export const lastPower = (m: Moment): string | undefined => m.state.powerEvent?.itemId;
export const extraTurns = (m: Moment): number => m.character.resources.extraTurnsRemaining ?? 0;
