import { getMonster } from '../../content/monsters';
import { withResetActionEconomy } from '../../engine/character/actions';
import { computeAC, isFullCaster } from '../../engine/character/derived';
import { createCombat } from '../../engine/combat';
import { forecastAttack } from '../../engine/combat/forecast';
import { createDiceRoller } from '../../engine/dice';
import { spellBonus } from '../../engine/items/number';
import type { Character } from '../../types/character';
import type { MonsterCombatant } from '../../types/combat';

/** What a blow of theirs does, asked to the rules themselves. Both hands strike, so the enemy must outlive the first one. Full of HP and without relics or blessings: what depends on the moment would make two items look different that aren't. */
export function blowOf(c: Character): [number, number] {
  const { state, character } = createCombat({ roller: createDiceRoller('blow'), character: withResetActionEconomy({ ...c, powerRelics: [], blessings: [], hp: { ...c.hp, current: c.hp.max } }), monsters: [{ def: getMonster('goblin') }] });
  const foe = state.combatants.find((q): q is MonsterCombatant => q.kind === 'monster')!;
  const sturdy = { ...foe, instance: { ...foe.instance, hp: { max: 9999, current: 9999, temp: 0 } } };
  return forecastAttack(character, { ...state, currentTurnIndex: state.turnOrder.indexOf('player'), combatants: state.combatants.map((q) => (q === foe ? sturdy : q)) }, foe.id)?.damage ?? [0, 0];
}

export type Fact = 'damage' | 'spells' | 'armor' | 'hp';

/** The numbers that gear moves, as they are now. A wizard's staff is for its spells, so nobody is told how hard it hits. */
export function factsOf(c: Character): Partial<Record<Fact, [number, number]>> {
  const one = (n: number): [number, number] => [n, n];
  return {
    ...(c.classId === 'wizard' ? {} : { damage: blowOf(c) }),
    ...(isFullCaster(c.classId) ? { spells: one(spellBonus(c)) } : {}),
    armor: one(computeAC(c)),
    hp: one(c.hp.max),
  };
}

export interface Change {
  fact: Fact;
  from: [number, number];
  to: [number, number];
  worse: boolean;
}

/** What would be different. */
export function changesBetween(now: Partial<Record<Fact, [number, number]>>, then: Partial<Record<Fact, [number, number]>>): Change[] {
  return (Object.keys(then) as Fact[]).flatMap((fact) => {
    const from = now[fact] ?? [0, 0], to = then[fact]!;
    return from.join() === to.join() ? [] : [{ fact, from, to, worse: to[0] + to[1] < from[0] + from[1] }];
  });
}
