import { ArmorSchema, WeaponSchema, type Armor, type Weapon } from '../../schemas/item';

/** Gear that changes how a fight goes, found one piece at a time. Shops and spoils don't know about it. */
export const HEADSMAN: Weapon = WeaponSchema.parse({
  id: 'headsman', kind: 'weapon', name: 'Headsman', category: 'martial', damage: '1d12', damageType: 'slashing',
  properties: ['heavy', 'two-handed'], damageMod: 4, cost: 400, rarity: 'legendary',
});
export const TOLLGATE: Armor = ArmorSchema.parse({ id: 'tollgate', kind: 'armor', name: 'Tollgate', category: 'shield', baseAC: 3, cost: 400, rarity: 'legendary' });
export const WIDOWS_PLATE: Armor = ArmorSchema.parse({ id: 'widows-plate', kind: 'armor', name: "Widow's Plate", category: 'heavy', baseAC: 16, fitted: true, cost: 400, rarity: 'legendary' });

export const NAMED_GEAR = [HEADSMAN, TOLLGATE, WIDOWS_PLATE] as const;
