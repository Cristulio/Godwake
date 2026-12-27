import type { Character } from '../../types/character';

/**
 * Modifier bundle produced by the active set of Camp Boons. Boons whose
 * effects are "applied at pick-time" (HP grants, stabilise charge bumps,
 * Eyes-of-the-Lich preview flag) are NOT represented here — only the ones
 * that need to be read each time a stat is derived.
 */
export interface CampBoonModifiers {
  attackBonus?: number;
  acBonus?: number;
  damageBonus?: number;
  spellDcBonus?: number;
  /** +N to spell attack rolls (Wizard parallel to Eye of the Hawk). */
  spellAttackBonus?: number;
  /** +N to spell damage (Wizard parallel to Blade of the Vow / Might). */
  spellDamageBonus?: number;
  wisSaveBonus?: number;
  /** +N to every saving throw. */
  saveBonus?: number;
  /** Taken off every hit the hero suffers. */
  damageReduction?: number;
  /** Percent of max HP healed at the start of each fight. */
  regenPctPerCombat?: number;
  /** Blade of the Vow grants 1 lowest-die reroll per combat. */
  weaponDamageRerollPerCombat?: number;
  /** Eyes of the Lich: widen crit range by N (stacks with affix/blessing bonuses). */
  critRangeBonus?: number;
}

export function aggregateCampBoonMods(boonIds: readonly string[]): CampBoonModifiers {
  const acc: CampBoonModifiers = {};
  for (const id of boonIds) {
    switch (id) {
      case 'eye-of-the-hawk':
        acc.attackBonus = (acc.attackBonus ?? 0) + 1;
        break;
      case 'eye-of-the-mind':
        acc.spellAttackBonus = (acc.spellAttackBonus ?? 0) + 1;
        break;
      case 'stillness-of-the-mind':
        acc.wisSaveBonus = (acc.wisSaveBonus ?? 0) + 1;
        break;
      case 'steel-of-the-brave':
        acc.acBonus = (acc.acBonus ?? 0) + 1;
        break;
      case 'surge-of-the-storm':
        acc.spellDcBonus = (acc.spellDcBonus ?? 0) + 1;
        break;
      case 'might-of-the-mountain':
        acc.damageBonus = (acc.damageBonus ?? 0) + 1;
        break;
      case 'blade-of-the-vow':
        acc.weaponDamageRerollPerCombat =
          (acc.weaponDamageRerollPerCombat ?? 0) + 3;
        break;
      case 'vow-of-the-tome':
        acc.spellDamageBonus = (acc.spellDamageBonus ?? 0) + 1;
        break;
      case 'eyes-of-the-lich':
        acc.attackBonus = (acc.attackBonus ?? 0) + 1;
        acc.critRangeBonus = (acc.critRangeBonus ?? 0) + 1;
        break;
      case 'gaze-of-the-lich':
        acc.spellAttackBonus = (acc.spellAttackBonus ?? 0) + 1;
        acc.critRangeBonus = (acc.critRangeBonus ?? 0) + 1;
        break;
      case 'callused-hands':
        acc.damageBonus = (acc.damageBonus ?? 0) + 1;
        break;
      case 'ember-ink':
        acc.spellDamageBonus = (acc.spellDamageBonus ?? 0) + 3;
        break;
      case 'pot-of-coals':
        acc.regenPctPerCombat = (acc.regenPctPerCombat ?? 0) + 10;
        break;
      case 'butchers-eye':
        acc.critRangeBonus = (acc.critRangeBonus ?? 0) + 1;
        break;
      case 'louder-word':
        acc.spellDcBonus = (acc.spellDcBonus ?? 0) + 1;
        acc.spellDamageBonus = (acc.spellDamageBonus ?? 0) + 2;
        break;
      case 'second-shirt':
        acc.damageReduction = (acc.damageReduction ?? 0) + 1;
        break;
      case 'knotted-string':
        acc.saveBonus = (acc.saveBonus ?? 0) + 2;
        break;
      case 'cut-straps':
        acc.damageBonus = (acc.damageBonus ?? 0) + 3;
        acc.acBonus = (acc.acBonus ?? 0) - 1;
        break;
      case 'candle-at-both-ends':
        acc.spellDamageBonus = (acc.spellDamageBonus ?? 0) + 8;
        acc.acBonus = (acc.acBonus ?? 0) - 1;
        break;
      case 'heavy-cloak':
        acc.damageReduction = (acc.damageReduction ?? 0) + 2;
        acc.saveBonus = (acc.saveBonus ?? 0) - 2;
        break;
      // vigor / mantle / patience / scar-tissue / red-thread are applied at pick-time (HP bumps, stabilise
      // budget). They never read here.
      default:
        break;
    }
  }
  return acc;
}

export function characterCampBoonMods(character: Character): CampBoonModifiers {
  return aggregateCampBoonMods(character.campBoons ?? []);
}
