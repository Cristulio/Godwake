import type { GearRarity, ItemRef } from '../../schemas/item';

/** 8-bit-dark colour per loot rarity. White = the plain starting kit. */
export const GEAR_RARITY_COLOR: Record<GearRarity, string> = {
  white: 'var(--color-text-secondary)',
  green: 'var(--color-status-poison)',
  blue: 'var(--color-status-frost)',
  purple: '#c08aff',
  legendary: 'var(--color-accent-gold)',
  // Distinct emerald frame for SET gear, set apart from the rolled
  // `green` (uncommon) so the two never read alike.
  set: '#35d08c',
};

/** The gear rarity of a carried item ref, defaulting to white for plain bases. */
export function refRarity(ref: ItemRef | null | undefined): GearRarity {
  return ref?.rolled?.rarity ?? 'white';
}
