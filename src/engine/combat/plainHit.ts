import { getItem } from '../../content/items';
import { abilityModifier } from '../../types/abilities';
import type { Character } from '../../types/character';
import { effectiveAbilityScores, isFullCaster, spellcastingMod } from '../character/derived';
import { parseDiceExpression } from '../dice';
import { swingBonus } from '../items/number';
import { attackWeaponId, weaponDamageDice } from './attack/playerAttack';

/** What the weapon in hand does by itself: its dice, its number, its own bonus and the ability behind it. */
export function plainHit(character: Readonly<Character>, dice: 'average' | 'highest' = 'average'): number {
  const weapon = getItem(attackWeaponId(character) ?? 'dagger');
  if (weapon.kind !== 'weapon') return 0;
  const { count, die, modifier } = parseDiceExpression(weaponDamageDice(weapon, false));
  const scores = effectiveAbilityScores(character);
  const finesse = weapon.properties.includes('finesse') ? Math.max(scores.str, scores.dex) : scores.str;
  const ability = weapon.casterWeapon && isFullCaster(character.classId) ? spellcastingMod(character) : abilityModifier(weapon.properties.includes('ammunition') ? scores.dex : finesse);
  return count * (dice === 'highest' ? die : (die + 1) / 2) + modifier + (weapon.damageMod ?? 0) + swingBonus(character) + ability;
}
