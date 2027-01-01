import type { Item } from '../../schemas/item';
import { hasIcon } from '../ui/Icon';

const WEAPON_ICONS: Array<[RegExp, string]> = [
  [/claws|fang$/, 'claws'],
  [/monk-fists/, 'fists'],
  [/kama/, 'kama'],
  [/glaive/, 'glaive'],
  [/staff/, 'quarterstaff'],
  [/lute/, 'lute'],
  [/wand/, 'wand'],
  [/banner/, 'banner'],
  [/shadowdancer/, 'shortsword'],
  [/blade/, 'longsword'],
];

const POTION_ICONS: Record<string, string> = {
  'potion-of-healing': 'potion',
  'potion-of-strength': 'potion-gold',
  'potion-of-stone': 'potion-green',
  'potion-of-clarity': 'potion-blue',
};

/** The atlas picture for an item: its own shape where one was drawn, its kind otherwise. */
export function itemIconName(item: Item): string {
  switch (item.kind) {
    case 'weapon':
      if (item.id === 'bloodrage-fang') return 'greataxe';
      if (hasIcon(item.id)) return item.id;
      return WEAPON_ICONS.find(([re]) => re.test(item.id))?.[1] ?? 'attack';
    case 'armor':
      if (/hide|pelt/.test(item.id)) return 'hide';
      if (/padded/.test(item.id)) return 'padded';
      if (/cloak|mantle/.test(item.id)) return 'cloak';
      return item.category;
    case 'consumable':
      return POTION_ICONS[item.id] ?? 'potion';
    case 'accessory':
      if (/crown|circlet/.test(item.id)) return 'crown';
      if (/hood|cowl/.test(item.id)) return 'hood';
      if (/quiver/.test(item.id)) return 'quiver';
      if (/gauntlet/.test(item.id)) return 'gauntlet';
      if (/shroud/.test(item.id)) return 'cloak';
      return item.accessorySlot;
  }
}
