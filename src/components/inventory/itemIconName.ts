import { getItem } from '../../content/items';
import { isRelic } from '../../content/relics';
import { hasIcon } from '../ui/Icon';

const POTION_ICONS: Record<string, string> = {
  'potion-of-healing': 'potion',
  'potion-of-greater-healing': 'potion-greater',
  'potion-of-superior-healing': 'potion-superior',
  'potion-of-heroism': 'potion-gold',
  'potion-of-vigor': 'potion-blue',
  'elixir-of-iron': 'potion-green',
  antitoxin: 'potion-green',
  'oil-of-sharpness': 'oil',
};

/** The small picture for an item: its own shape where one was drawn, its kind otherwise. */
export function itemIconName(itemId: string): string {
  if (isRelic(itemId)) return 'relics';
  const item = getItem(itemId);
  switch (item.kind) {
    case 'weapon': {
      const like = item.countsAs ?? item.id;
      if (/claws/.test(like)) return 'claws';
      if (/fists/.test(like)) return 'fists';
      if (/lute/.test(like)) return 'lute';
      return hasIcon(like) ? like : 'attack';
    }
    case 'armor':
      return item.category === 'trinket' ? 'charm' : item.category === 'light' && item.fitted ? 'medium' : item.category;
    case 'consumable':
      return POTION_ICONS[item.id] ?? 'potion';
    case 'accessory':
      return item.accessorySlot;
  }
}
