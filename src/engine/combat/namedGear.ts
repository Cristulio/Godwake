import { getItem } from '../../content/items';
import { HEADSMAN, TOLLGATE, WIDOWS_PLATE } from '../../content/items/named';
import { t } from '../../i18n';
import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { abilityModifier } from '../../types/abilities';
import { effectiveAbilityScores } from '../character/derived';
import { parseDiceExpression } from '../dice';
import { combatResult, patchResources, type CombatActionResult } from './types';
import { applyDamage, evaluateCombatEnd, nextLogId } from './attack/damage';
import { attackWeaponId, weaponDamageDice } from './attack/playerAttack';
import { appendLog } from './log';
import { attachCombatVfx } from './vfx';

const healthOf = (state: CombatState, id: string) => {
  const c = state.combatants.find((q) => q.id === id);
  return c?.kind === 'monster' ? c.instance.hp.current : 0;
};

const worked = (state: CombatState, itemId: string): CombatState => ({ ...state, powerEvent: { id: (state.powerEvent?.id ?? 0) + 1, itemId } });

/** Headsman: what a killing blow has left over hits the next enemy, and goes on while it kills. */
export function carryOn(before: CombatState, targetId: string, weaponId: string, after: CombatActionResult): CombatActionResult {
  const blow = after.state.lastAttack;
  if (weaponId !== HEADSMAN.id || !blow?.hit || blow.id === before.lastAttack?.id || healthOf(after.state, targetId) > 0) return after;
  let left = (blow.damageDealt ?? 0) - healthOf(before, targetId);
  let { state, character } = after;
  for (const next of after.state.combatants) {
    if (left <= 0) break;
    const health = healthOf(state, next.id);
    if (next.kind !== 'monster' || health <= 0) continue;
    const dealt = applyDamage(state, next.id, [{ amount: left, type: HEADSMAN.damageType }], character);
    character = dealt.character;
    state = appendLog(dealt.state, {
      id: nextLogId(dealt.state),
      kind: 'damage',
      text: t('combat.log.carriesOn', { target: next.instance.displayName, dmg: dealt.landed }) + dealt.note,
    });
    left -= health;
    if (state.powerEvent === after.state.powerEvent) state = worked(state, HEADSMAN.id);
  }
  const ended = evaluateCombatEnd(state, character);
  return combatResult(ended.state, ended.character);
}

/** Tollgate: a charged blow that meets the guard is answered at once, as hard as the weapon can. */
export function strikeBack(result: CombatActionResult, attackerId: string): CombatActionResult {
  const { state, character } = result;
  const weapon = getItem(attackWeaponId(character) ?? HEADSMAN.id);
  if (character.equipped.offHand?.itemId !== TOLLGATE.id || character.hp.current <= 0 || healthOf(state, attackerId) <= 0 || weapon.kind !== 'weapon') return result;
  const { count, die, modifier } = parseDiceExpression(weaponDamageDice(weapon, false));
  const scores = effectiveAbilityScores(character);
  const ability = weapon.properties.includes('finesse') ? Math.max(scores.str, scores.dex) : scores.str;
  const amount = count * die + modifier + (weapon.damageMod ?? 0) + abilityModifier(ability);
  const dealt = applyDamage(attachCombatVfx(worked(state, TOLLGATE.id), 'slash', 'player', attackerId), attackerId, [{ amount, type: weapon.damageType }], character);
  const foe = state.combatants.find((c) => c.id === attackerId);
  return {
    character: dealt.character,
    state: appendLog(dealt.state, {
      id: nextLogId(dealt.state),
      kind: 'damage',
      text: t('combat.log.strikesBack', { name: character.name, target: foe?.kind === 'monster' ? foe.instance.displayName : '', dmg: dealt.landed }) + dealt.note,
    }),
  };
}

/** Widow's Plate: the first fall below half health in a fight gives another turn. */
export function secondBreath(before: Readonly<Character>, result: CombatActionResult): CombatActionResult {
  const { state, character } = result, half = character.hp.max / 2;
  if (character.equipped.armor?.itemId !== WIDOWS_PLATE.id || state.secondBreathSpent || state.status !== 'active') return result;
  if (before.hp.current < half || character.hp.current >= half || character.hp.current <= 0) return result;
  return combatResult(
    appendLog({ ...attachCombatVfx(worked(state, WIDOWS_PLATE.id), 'action-surge', 'player'), secondBreathSpent: true }, { id: nextLogId(state), kind: 'system', text: t('combat.log.secondBreath', { name: character.name }) }),
    patchResources(character, { extraTurnsRemaining: (character.resources.extraTurnsRemaining ?? 0) + 1 }),
  );
}
