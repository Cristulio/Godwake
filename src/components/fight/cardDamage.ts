import { getMonster } from '../../content/monsters';
import { casterSpellSlots, withResetActionEconomy } from '../../engine/character/actions';
import { forecastAttack, forecastSpell, type Forecast } from '../../engine/combat/forecast';
import { rollPlayerSave } from '../../engine/combat/holdPerson';
import { applyPlayerCondition, DEFAULT_WEAKENED_AMOUNT } from '../../engine/combat/playerConditions';
import { createDiceRoller } from '../../engine/dice';
import type { Character } from '../../types/character';
import type { CombatState, MonsterInstance } from '../../types/combat';
import type { ConditionName } from '../../types/conditions';

type Range = [number, number];

/**
 * The same fight with enemies nothing can kill and a hero who hasn't moved yet: a card says all the damage a move does,
 * not only what the next enemy can still lose, and says the same before and after using it.
 */
function calm(character: Character, state: CombatState): [Character, CombatState] {
  const rested = withResetActionEconomy(character);
  return [
    { ...rested, conditions: [], resources: { ...rested.resources, spellSlots: { ...casterSpellSlots(character) } } },
    {
      ...state, status: 'active', currentTurnIndex: state.turnOrder.indexOf('player'), playerAttacksThisTurn: 0,
      combatants: state.combatants.map((c) => (c.kind === 'monster' ? { ...c, instance: { ...c.instance, hp: { max: 9999, current: 9999, temp: 0 } } } : c)),
    },
  ];
}

let last: { character: Character; state: CombatState; target: string; damage: Range | null } | null = null;

/** The next swing. Asked again on every repaint, so the last answer is kept. */
export function attackDamage(character: Character, state: CombatState, target: string): Range | null {
  if (last?.character !== character || last.state !== state || last.target !== target) {
    const [c, s] = calm(character, state);
    last = { character, state, target, damage: forecastAttack({ ...c, martialOffenseActive: character.martialOffenseActive }, s, target)?.damage ?? null };
  }
  return last.damage;
}

/** Working out a spell means playing it hundreds of times, and it only changes with what the hero is and wears and who is in front. */
const known = new Map<string, Forecast | null>();

export function spellOutlook(character: Character, state: CombatState, spellId: string, target: string): Forecast | null {
  const foe = state.combatants.find((c) => c.id === target);
  const key = [spellId, foe?.kind === 'monster' && foe.instance.defId, character.classId, character.subclassId, character.level, JSON.stringify(character.baseAbilityScores), JSON.stringify(character.equipped), character.blessings.join(), character.blessingsSealed, character.gift, JSON.stringify(character.drunk)].join('|');
  if (!known.has(key)) {
    // Alone with one enemy: with more, the range would mix who resists with who doesn't.
    const [c, s] = calm(character, state), here = (id: string) => id === target || id === 'player';
    known.set(key, forecastSpell(c, { ...s, combatants: s.combatants.filter((q) => here(q.id)), turnOrder: ['player', target], currentTurnIndex: 0 }, spellId, target));
  }
  return known.get(key)!;
}

const percent = (share: number) => Math.round(share * 100);

const asked = new WeakMap<CombatState, Map<string, { character: Character; odds: { now: number; was: number } | null }>>();

/** The hero's chance to hit somebody with a condition on them and without it, in percent. */
export function accuracy(character: Character, state: CombatState, target: string, name: ConditionName): { now: number; was: number } | null {
  const kept = asked.get(state) ?? new Map();
  asked.set(state, kept);
  const key = `${name}|${target}`;
  if (kept.get(key)?.character !== character) {
    const [c, s] = calm(character, state);
    const chance = (who: Character) => forecastAttack(who, s, target)?.chance;
    const without = { ...c, conditions: character.conditions.filter((q) => q.name !== name) };
    const was = chance(without), now = chance(applyPlayerCondition(without, { name, rounds: 1 }));
    kept.set(key, { character, odds: was === undefined || now === undefined ? null : { now: percent(now), was: percent(was) } });
  }
  return kept.get(key)!.odds;
}

/** What an enemy's plan to leave something on the hero would do: how likely it is to work, how much it takes away and for how many turns. */
export function threat(character: Character, { defId, intent }: MonsterInstance): { chance: number; amount: number; turns: number } | null {
  const action = intent && getMonster(defId).actions.find((a) => a.kind === intent.actionKind && a.name === intent.actionName);
  if (!action || !('saveDC' in action) || !('saveAbility' in action) || action.saveDC === undefined || !action.saveAbility) return null;
  const { mod, advantage } = rollPlayerSave(createDiceRoller('threat'), character, action.saveAbility, action.saveDC);
  const fail = Math.min(1, Math.max(0, (action.saveDC - mod - 1) / 20));
  return { chance: percent(advantage ? fail * fail : fail), amount: ('amount' in action && Number(action.amount)) || DEFAULT_WEAKENED_AMOUNT, turns: ('durationRounds' in action && Number(action.durationRounds)) || 1 };
}
