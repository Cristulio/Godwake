import { ArmorSchema, type Armor } from '../../schemas/item';

export const LEATHER_ARMOR: Armor = ArmorSchema.parse({ id: 'leather-armor', kind: 'armor', name: 'Leather Armor', category: 'light', baseAC: 11 });
export const CHAIN_MAIL: Armor = ArmorSchema.parse({ id: 'chain-mail', kind: 'armor', name: 'Chain Mail', category: 'heavy', baseAC: 16 });
export const SHIELD: Armor = ArmorSchema.parse({ id: 'shield', kind: 'armor', name: 'Shield', category: 'shield', baseAC: 2 });

export const ALL_ARMOR: Armor[] = [LEATHER_ARMOR, CHAIN_MAIL, SHIELD];
