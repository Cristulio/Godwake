import { getItem } from '../../content/items';
import { t } from '../../i18n';
import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { abilityModifier } from '../../types/abilities';
import { effectiveAbilityScores } from '../character/derived';
import { parseDiceExpression } from '../dice';
import { swingBonus } from '../items/number';
import { hasPower } from '../items/worn';
import type { CombatActionResult } from './types';
import { applyDamage, evaluateCombatEnd, nextLogId } from './attack/damage';
import { attackWeaponId, weaponDamageDice } from './attack/playerAttack';
import { appendLog } from './log';
import { grantTurn } from './powers/extraTurn';
import { foeOf, livingFoes, tell, worked } from './powers/memory';
import { attachCombatVfx } from './vfx';

const healthOf = (state: CombatState, id: string) => foeOf(state, id)?.hp.current ?? 0;

/** Headsman: what a killing blow has left over hits the next enemy, and goes on while it kills. */
export function carryOn(before: CombatState, targetId: string, weaponId: string, after: CombatActionResult): CombatActionResult {
  const blow = after.state.lastAttack;
  if (weaponId !== 'headsman' || !blow?.hit || blow.id === before.lastAttack?.id || healthOf(after.state, targetId) > 0) return after;
  const all = (state: CombatState, id: string) => healthOf(state, id) + (foeOf(state, id)?.hp.temp ?? 0);
  let left = (blow.damageDealt ?? 0) - all(before, targetId);
  let { state, character } = after;
  for (const { id, displayName } of livingFoes(after.state)) {
    if (left <= 0) break;
    const health = all(state, id);
    if (health <= 0) continue;
    const dealt = applyDamage(worked(state, 'headsman'), id, [{ amount: left, type: 'slashing' }], character, { settled: true });
    character = dealt.character;
    state = tell(dealt.state, t('combat.log.carriesOn', { target: displayName, dmg: dealt.landed }) + dealt.note, 'damage');
    left -= health;
  }
  return evaluateCombatEnd(state, character);
}

/** Tollgate: a charged blow that meets the guard is answered at once, as hard as the weapon can. */
export function strikeBack(result: CombatActionResult, attackerId: string): CombatActionResult {
  const { state, character } = result;
  const weapon = getItem(attackWeaponId(character) ?? 'longsword');
  if (!hasPower(character, 'tollgate') || character.hp.current <= 0 || healthOf(state, attackerId) <= 0 || weapon.kind !== 'weapon') return result;
  const { count, die, modifier } = parseDiceExpression(weaponDamageDice(weapon, false));
  const scores = effectiveAbilityScores(character);
  const ability = weapon.properties.includes('finesse') ? Math.max(scores.str, scores.dex) : scores.str;
  const amount = count * die + modifier + (weapon.damageMod ?? 0) + swingBonus(character) + abilityModifier(ability);
  const dealt = applyDamage(attachCombatVfx(worked(state, 'tollgate'), 'slash', 'player', attackerId), attackerId, [{ amount, type: weapon.damageType }], character);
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
  if (state.secondBreathSpent || !hasPower(character, 'widows-plate')) return result;
  if (before.hp.current < half || character.hp.current >= half || character.hp.current <= 0) return result;
  const given = grantTurn(state, character, 'widows-plate');
  return given.state === state ? result : { ...given, state: { ...given.state, secondBreathSpent: true } };
}
