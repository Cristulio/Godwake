import { getMonster } from '../../content/monsters';
import { withResetActionEconomy } from '../../engine/character/actions';
import { computeAC, isFullCaster } from '../../engine/character/derived';
import { createCombat } from '../../engine/combat';
import { attackWeaponId, playerAttack } from '../../engine/combat/attack/playerAttack';
import { forecastAttack } from '../../engine/combat/forecast';
import { rehearse } from '../../engine/combat/rehearsal';
import { createDiceRoller } from '../../engine/dice';
import { spellBonus } from '../../engine/items/number';
import type { Character } from '../../types/character';

/**
 * What a blow of theirs does and its bonus to hit, asked to the rules themselves. Both hands strike and a bow shoots before the
 * fight starts, so the enemy must outlive that. Full of HP and without relics or blessings: what depends on the moment would make
 * two items look different that aren't.
 */
const blowOf = (c: Character): { damage: [number, number]; aim: number } => rehearse(() => {
  const roller = createDiceRoller('blow');
  const opened = createCombat({ roller, character: withResetActionEconomy({ ...c, powerRelics: [], blessings: [], hp: { ...c.hp, current: c.hp.max } }), monsters: [{ def: { ...getMonster('goblin'), maxHp: 9999 } }] });
  const { character } = opened, state = { ...opened.state, currentTurnIndex: opened.state.turnOrder.indexOf('player') };
  const { id } = state.combatants.find((q) => q.kind === 'monster')!, weapon = attackWeaponId(character);
  if (!weapon) return { damage: [0, 0], aim: 0 };
  const { lastAttack, attackEvents } = playerAttack({ roller, character, state }, id, weapon).state;
  return { damage: forecastAttack(character, state, id)?.damage ?? [0, 0], aim: (attackEvents?.[1] ? attackEvents[0] : lastAttack)?.attackBonus ?? 0 };
});

export type Fact = 'damage' | 'aim' | 'spells' | 'armor' | 'hp';
/** The ones that are added to something, and say so with a plus. */
export const BONUS: readonly Fact[] = ['aim', 'spells'];

/** The numbers that gear moves, as they are now. A wizard's staff is for its spells, so nobody is told how hard it hits. */
export function factsOf(c: Character): Partial<Record<Fact, [number, number]>> {
  const one = (n: number): [number, number] => [n, n], blow = c.classId === 'wizard' ? null : blowOf(c);
  return {
    ...(blow ? { damage: blow.damage, aim: one(blow.aim) } : {}),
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
