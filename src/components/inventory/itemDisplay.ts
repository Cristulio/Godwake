import type { Affix, GearRarity, Item, ItemRef } from '../../schemas/item';
import type { ClassId, Rarity } from '../../schemas/ids';
import { t, getLocalized } from '../../i18n';
import { getItem, getAffix } from '../../content/items';
import { isFullCaster } from '../../engine/character/derived';
import { affixDominance } from '../../engine/items/rollItem';
import { scaleAffixMagnitude } from '../../engine/items/twoHandedPremium';

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Localized damage-type word (reads the shared combat namespace, owned elsewhere). */
export function localizedDamageType(type: string): string {
  const key = `combat.dmg.${type}`;
  const v = t(key);
  return v === key ? type : v;
}

/** The same word as it follows "damage" in a sentence: Spanish says "daño cortante" but "daño de fuego". */
export function damageOf(type: string): string {
  return t(`combat.dmgOf.${type}`);
}

/** Localized loot-rarity word (white/green/blue/purple/legendary/set). */
export function gearRarityLabel(rarity: GearRarity): string {
  return t(`screens.rarity.gear.${rarity}`);
}

/** Localized D&D base-item rarity word (common…artifact). */
export function dndRarityLabel(rarity: Rarity): string {
  return t(`screens.rarity.dnd.${rarity}`);
}

/** Localized weapon-property word (finesse, heavy, …), falling back to the raw id. */
export function weaponPropertyLabel(prop: string): string {
  const key = `screens.itemTooltip.property.${prop}`;
  const v = t(key);
  return v === key ? prop : v;
}

/**
 * The localized display name of a carried item. White / un-rolled items resolve
 * to the base name; rolled loot is rebuilt from its parts so each one is
 * translated (the baked `rolled.name` is English). Set pieces read the setGear
 * namespace. A language that gives its base nouns a `gender` puts the adjective
 * after the noun, makes it agree, and ends on the +N; English keeps the order of
 * `rolledItemName`.
 */
export function localizedItemName(ref: ItemRef): string {
  if (!ref?.itemId) return ref?.rolled?.name ?? '';
  const base = getItem(ref.itemId);
  if (ref.rolled?.rarity === 'set') {
    return getLocalized('setGear', ref.itemId, 'name', ref.rolled.name ?? base.name);
  }
  const baseName = getLocalized('items', base.id, 'name', base.name);
  if (!ref.rolled) return baseName;
  const affixes = ref.rolled.affixes.map(getAffix);
  const dominant = (kind: 'prefix' | 'suffix') =>
    affixes
      .filter((a) => a.namePart.kind === kind)
      .sort((a, b) => affixDominance(b) - affixDominance(a))[0];
  const word = (affix: Affix | undefined) =>
    affix && getLocalized('items', affix.id, 'word', affix.namePart.word);
  const prefix = dominant('prefix');
  const suffix = word(dominant('suffix'));
  const enh = ref.rolled.enhancement ?? 0;
  const plus = enh > 0 && `+${enh}`;
  const gender = getLocalized('items', base.id, 'gender', '');
  const parts = gender
    ? [baseName, prefix && getLocalized('items', prefix.id, gender, word(prefix)!), suffix, plus]
    : [plus, word(prefix), baseName, suffix];
  return parts.filter(Boolean).join(' ');
}

/**
 * Localized one-line effect of an affix id. `scale` is what the carrying item
 * reads its affixes at (affixScaleForRef): on a two-hander the line prints the
 * number the engine uses, not the one-handed roll.
 */
export function localizedAffixEffect(affixId: string, scale = 1): string {
  let affix;
  try {
    affix = getAffix(affixId);
  } catch {
    return affixId;
  }
  const text = getLocalized('items', affixId, 'effect', affix.effect);
  const base = Object.values(affix.modifiers).find((v) => typeof v === 'number');
  if (base === undefined) return text;
  const scaled = scaleAffixMagnitude(base, scale);
  const swapped = text.replace(new RegExp(`(?<!\\d)${base}(?!\\d)`), String(scaled));
  return affix.modifiers.critRangeBonus
    ? swapped.replace(`${20 - base}-20`, `${20 - scaled}-20`)
    : swapped;
}

/**
 * The base mechanical one-liner for an item, shown under its name in the pack
 * and on shop rows. Weapons read their base damage (so shop rows aren't just
 * "affixes only"), armour its AC, accessories the slot they fill (a bone charm
 * reads as "Amulet") — no redundant "affixes only" tag.
 */
export function baseStatLine(item: Item): string {
  switch (item.kind) {
    case 'weapon': {
      // Always state handedness — a two-hander blocks a shield/orb off-hand, and
      // players couldn't tell 1H from 2H at a glance.
      const hands = item.properties.includes('two-handed')
        ? t('screens.itemDisplay.twoHanded')
        : item.versatileDamage
          ? t('screens.itemDisplay.versatileHands', { dice: item.versatileDamage })
          : t('screens.itemDisplay.oneHanded');
      const dice = item.damageMod ? `${item.damage}+${item.damageMod}` : item.damage;
      const toHit = item.attackMod ? ` · ${t('equip.toHit', { n: item.attackMod })}` : '';
      return `${dice} ${localizedDamageType(item.damageType)} · ${hands}${toHit}`;
    }
    case 'armor':
      if (item.category === 'shield') return t('screens.itemDisplay.acShield', { n: item.baseAC });
      if (item.category === 'robe') return t('screens.itemDisplay.robeNoAc');
      if (item.category === 'orb') return t('screens.itemDisplay.orbNoAc');
      return t('screens.itemDisplay.armorAc', { cat: categoryLabel(item.category), n: item.baseAC });
    case 'consumable':
      if (item.description) return getLocalized('items', item.id, 'description', item.description);
      return item.healDice ? t('screens.itemDisplay.heal', { dice: item.healDice }) : consumableEffectLabel(item.effect);
    case 'accessory':
      return slotLabel(item.accessorySlot);
  }
}

/**
 * What the "+N" in an item's name does. Weapons add it to attack and damage,
 * and in a full caster's main hand to most spells too (spells/scaling.ts).
 * Armour and shields add it to AC. Null when there is none.
 */
export function enhancementLine(item: Item, enhancement: number, classId?: ClassId): string | null {
  if (enhancement <= 0) return null;
  switch (item.kind) {
    case 'weapon':
      return classId && (isFullCaster(classId) || classId === 'paladin')
        ? t('equip.enhanceWeaponCaster', { n: enhancement })
        : t('equip.enhanceWeapon', { n: enhancement });
    case 'armor':
      return item.category === 'robe' || item.category === 'orb'
        ? null
        : t('equip.enhanceArmor', { n: enhancement });
    default:
      return null;
  }
}

/** Short "what it is / what slot it fills" tag — the equip target in words. */
export function itemTypeLabel(item: Item): string {
  switch (item.kind) {
    case 'weapon':
      return t('screens.itemDisplay.weaponLabel');
    case 'armor':
      if (item.category === 'shield') return t('screens.itemDisplay.shieldLabel');
      if (item.category === 'robe') return t('screens.itemDisplay.robeLabel');
      if (item.category === 'orb') return t('screens.itemDisplay.orbLabel');
      return t('screens.itemDisplay.armorLabel', { cat: categoryLabel(item.category) });
    case 'consumable':
      return t('screens.itemDisplay.consumableLabel');
    case 'accessory':
      return slotLabel(item.accessorySlot);
  }
}

/** Tooltip kind line, e.g. "martial weapon" / "heavy armor" / "amulet · accessory". */
export function itemKindLabel(item: Item): string {
  switch (item.kind) {
    case 'weapon':
      return t('screens.itemDisplay.weaponKind', { cat: categoryLabel(item.category) });
    case 'armor':
      if (item.category === 'shield') return t('screens.itemDisplay.shieldLabel');
      if (item.category === 'robe') return t('screens.itemDisplay.robeLabel');
      if (item.category === 'orb') return t('screens.itemDisplay.orbLabel');
      return t('screens.itemDisplay.armorKind', { cat: categoryLabel(item.category) });
    case 'consumable':
      return t('screens.itemDisplay.consumableKind', { effect: consumableEffectLabel(item.effect) });
    case 'accessory':
      return t('screens.itemDisplay.accessoryKind', { slot: slotLabel(item.accessorySlot) });
  }
}

function categoryLabel(cat: string): string {
  const key = `screens.itemDisplay.category.${cat}`;
  const v = t(key);
  return v === key ? cap(cat) : v;
}

function slotLabel(slot: string): string {
  const key = `screens.itemDisplay.slot.${slot}`;
  const v = t(key);
  return v === key ? cap(slot) : v;
}

function consumableEffectLabel(effect: string): string {
  const key = `screens.itemDisplay.consumable.${effect}`;
  const v = t(key);
  return v === key ? effect : v;
}
