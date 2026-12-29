import type { useT } from '../../i18n/useT';
import { martialOffenseDamage } from '../../engine/combat/martialResource';
import type { Character } from '../../types/character';
import type { CombatState, MonsterCombatant } from '../../types/combat';
import type { ActiveCondition } from '../../types/conditions';
import { CONDITION_ICON } from '../combat/CombatHUD';

type T = ReturnType<typeof useT>['t'];

/** Something that lasts on somebody: what it's called and what it does, in words anyone knows. */
export interface Lasting {
  id: string;
  icon: string;
  name: string;
  why: string;
  /** Turns left, when it runs out by itself. */
  turns?: number;
  good: boolean;
}

const turnsOf = ({ duration }: ActiveCondition) => (duration.kind === 'rounds' ? duration.value : undefined);

const conditions = (all: ActiveCondition[], who: 'you' | 'foe', t: T): Lasting[] =>
  all.map((c) => ({ id: c.name, icon: CONDITION_ICON[c.name] ?? 'debuff', name: t(`fight.state.${c.name}`), why: t(`fight.why.${who}.${c.name}`), turns: turnsOf(c), good: who === 'foe' }));

export function heroStates(c: Character, state: CombatState, t: T): Lasting[] {
  const on = (is: unknown, id: string, icon: string, params?: Record<string, number>): Lasting[] =>
    is ? [{ id, icon, name: t(`fight.state.${id}`), why: t(`fight.why.you.${id}`, params), good: true }] : [];
  return [
    ...conditions(c.conditions, 'you', t),
    ...on(c.guarding, 'guard', 'shield'),
    ...on(c.martialOffenseActive, 'offense', 'power-attack', { n: c.martialOffenseActive ? martialOffenseDamage(c) : 0 }),
    ...on(c.martialDisruptActive, 'disrupt', 'disrupt'),
    ...on(c.resources.shieldActive, 'shield', 'ward'),
    ...on((c.resources.extraTurnsRemaining ?? 0) > 0 && state.status === 'active', 'extraTurn', 'time'),
  ];
}

export function foeStates({ id, instance }: MonsterCombatant, state: CombatState, t: T): Lasting[] {
  const on = (is: unknown, key: string, icon: string): Lasting[] => (is ? [{ id: key, icon, name: t(`fight.state.${key}`), why: t(`fight.why.foe.${key}`), good: true }] : []);
  return [
    ...on(instance.offBalance, 'offBalance', 'disrupt'),
    ...on((instance.staggeredTurns ?? 0) > 0, 'losesTurn', 'stun'),
    ...on(state.huntersMarkTargetId === id, 'mark', 'hunters-mark'),
    ...conditions(instance.conditions, 'foe', t),
  ];
}
