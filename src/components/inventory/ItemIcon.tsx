import type { GearRarity, Item } from '../../schemas/item';
import type { Rarity } from '../../schemas/ids';
import { Icon } from '../ui/Icon';
import { itemIconName } from './itemIconName';
import { GEAR_RARITY_COLOR } from './rarity';

interface ItemIconProps {
  item: Item;
  size?: number;
  className?: string;
  /** Rolled-loot rarity. When set, the frame uses the gear palette. */
  gearRarity?: GearRarity;
}

const RARITY_FRAME: Record<Rarity, string> = {
  common: 'var(--color-border-warm)',
  uncommon: 'var(--color-status-poison)',
  rare: 'var(--color-status-frost)',
  'very-rare': 'var(--color-accent-amber)',
  legendary: 'var(--color-accent-gold)',
  artifact: 'var(--color-accent-blood)',
};

export function ItemIcon({ item, size = 56, className = '', gearRarity }: ItemIconProps) {
  const color = gearRarity && gearRarity !== 'white' ? GEAR_RARITY_COLOR[gearRarity] : RARITY_FRAME[item.rarity];
  return (
    <span
      className={`item-icon ${className}`}
      style={{ width: size, height: size, borderColor: color, background: `radial-gradient(circle at 50% 60%, color-mix(in oklab, ${color} 34%, #0d0807), #0d0807 78%)` }}
    >
      <Icon name={itemIconName(item)} size={Math.floor((size - 6) / 24) * 24 || 24} />
    </span>
  );
}
