import type { useT } from '../../i18n/useT';
import { huntersMarkDice } from '../../engine/combat/huntersMark';
import { isMarked } from '../../engine/combat/powers/damage';
import { martialOffenseAttackBonus, martialOffenseDamage } from '../../engine/combat/martialResource';
import { DEFAULT_WEAKENED_AMOUNT } from '../../engine/combat/playerConditions';
import type { Character } from '../../types/character';
import type { CombatState, MonsterCombatant } from '../../types/combat';
import type { ActiveCondition } from '../../types/conditions';
import { CONDITION_ICON, LASTING_POTIONS, POTION_ICON } from '../combat/CombatHUD';
import { accuracy } from './cardDamage';

type T = ReturnType<typeof useT>['t'];

/** Something that lasts on somebody: what it's called and what it does, in words anyone knows. */
export interface Lasting {
  id: string;
  icon: string;
  name: string;
  why: string;
  /** What only fits in its note. */
  more?: string;
  /** Turns left, when it runs out by itself. */
  turns?: number;
  good: boolean;
}

const turnsOf = ({ duration }: ActiveCondition) => (duration.kind === 'rounds' ? duration.value : undefined);

const conditions = (all: ActiveCondition[], who: 'you' | 'foe', t: T, odds: (c: ActiveCondition) => Record<string, string | number> = () => ({})): Lasting[] =>
  all.map((c) => ({ id: c.name, icon: CONDITION_ICON[c.name] ?? 'debuff', name: t(`fight.state.${c.name}`), why: t(`fight.why.${who}.${c.name}`, { n: c.level ?? DEFAULT_WEAKENED_AMOUNT, ...odds(c) }), turns: turnsOf(c), good: who === 'foe' }));

/** `against` is the enemy the numbers are about: a chance to hit is always somebody's. */
export function heroStates(c: Character, state: CombatState, against: MonsterCombatant | undefined, t: T): Lasting[] {
  const on = (is: unknown, id: string, icon: string, params?: Record<string, number>): Lasting[] =>
    is ? [{ id, icon, name: t(`fight.state.${id}`), why: t(`fight.why.you.${id}`, params), good: true }] : [];
  return [
    ...conditions(c.conditions, 'you', t, ({ name }) => ({ foe: against?.instance.displayName ?? '', ...((against && accuracy(c, state, against.id, name)) ?? { now: 0, was: 0 }) }))
      .map((s) => ({ ...s, more: [s.id === 'poisoned' && t('fight.why.noDamage'), (s.id === 'blinded' || s.id === 'restrained') && t('fight.why.rollTwice')].filter(Boolean).join(' ') || undefined })),
    ...on(c.guarding, 'guard', 'shield'),
    ...LASTING_POTIONS.flatMap((id) => on(c.drunk?.[id], id, POTION_ICON[id]).map((s) => ({ ...s, turns: c.drunk![id] }))),
    ...on(c.martialOffenseActive, martialOffenseAttackBonus(c) ? 'offenseHit' : 'offense', 'power-attack', { n: c.martialOffenseActive ? martialOffenseDamage(c) : 0, acc: martialOffenseAttackBonus(c) * 5 }),
    ...on(c.martialDisruptActive, 'disrupt', 'disrupt'),
    ...on(c.resources.shieldActive, 'shield', 'ward'),
    ...on((c.resources.extraTurnsRemaining ?? 0) > 0 && state.status === 'active', 'extraTurn', 'time'),
  ];
}

export function foeStates({ id, instance }: MonsterCombatant, state: CombatState, hero: Character, t: T): Lasting[] {
  const on = (is: unknown, key: string, icon: string, params?: Record<string, number>): Lasting[] => (is ? [{ id: key, icon, name: t(`fight.state.${key}`), why: t(`fight.why.foe.${key}`, params), good: true }] : []);
  return [
    ...on(instance.offBalance, 'offBalance', 'disrupt'),
    ...on((instance.staggeredTurns ?? 0) > 0, 'losesTurn', 'stun'),
    ...on(isMarked(state, id), 'mark', 'hunters-mark', { a: huntersMarkDice(hero), b: huntersMarkDice(hero) * 6 }),
    ...(instance.venom ? [{ id: 'venom', icon: 'poison', name: t('fight.state.venom'), why: t('fight.why.foe.venom', { n: instance.venom.damage }), turns: instance.venom.turns, good: true }] : []),
    ...conditions(instance.conditions, 'foe', t),
  ];
}
