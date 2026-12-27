import type { AffixModifiers, ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { getItem } from '../../content/items';
import { canDualWield } from '../../engine/character/equip';
import { isFullCaster } from '../../engine/character/derived';

/** Why a bonus is dimmed: the hero has no use for it, or only when swinging a weapon. */
export type DimReason = 'dimmedNoUse' | 'dimmedWeaponOnly';

type Use = 'yes' | 'weapon' | 'no';

function useOf(key: keyof AffixModifiers, character: Character, ref?: ItemRef): Use {
  const { classId } = character;
  const when = (ok: boolean): Use => (ok ? 'yes' : 'no');
  switch (key) {
    // These need a weapon hit. A druid's claws and a bard's War Lute are weapon
    // hits; a wizard can swing a staff but rarely wants to.
    case 'attackBonus':
    case 'damageBonus':
    case 'bleedDamage':
    case 'regenPerTurn':
    case 'followupDamageBonus':
      return classId === 'wizard' ? 'weapon' : 'yes';
    case 'lifestealPct': {
      // Twin Fury's second great weapon heals nothing (playerAttack).
      const offHand = ref !== undefined && character.equipped.offHand === ref;
      const item = ref && getItem(ref.itemId);
      if (offHand && item?.kind === 'weapon' && item.properties.includes('two-handed')) return 'no';
      return classId === 'wizard' ? 'weapon' : 'yes';
    }
    case 'offHandDamageBonus':
      return when(canDualWield(character));
    case 'rageDamageBonus':
      return when(classId === 'barbarian');
    case 'markDamageBonus':
      return when(classId === 'ranger');
    case 'sneakDamageBonus':
      return when(classId === 'rogue');
    case 'spellDcBonus':
    case 'spellDamageBonus':
    case 'spellLifestealPct':
    case 'bonusSpellSlotsL1':
      return when(isFullCaster(classId) || classId === 'paladin');
    // Only Scorching Ray, Void Ray and the bard's dirge roll to hit.
    case 'spellAttackBonus':
      return when(classId === 'wizard' || classId === 'bard');
    default:
      return 'yes';
  }
}

/**
 * Why this hero gets nothing from an effect, or null when any part of it works.
 * Pass the worn `ref` so a rule that depends on the hand it sits in can apply.
 */
export function dimReason(
  modifiers: AffixModifiers,
  character: Character | null | undefined,
  ref?: ItemRef,
): DimReason | null {
  if (!character) return null;
  const uses = (Object.keys(modifiers) as (keyof AffixModifiers)[])
    .filter((key) => modifiers[key] !== undefined)
    .map((key) => useOf(key, character, ref));
  if (uses.length === 0 || uses.includes('yes')) return null;
  return uses.includes('weapon') ? 'dimmedWeaponOnly' : 'dimmedNoUse';
}
