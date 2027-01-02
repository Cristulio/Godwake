/** What a new life can start with: something good that always has a price. A life picks one. */
export const GIFTS = [
  'glassbone',
  'stonehide',
  'cursed-coin',
  'old-soldier',
  'magpies-eye',
  'berserkers-patience',
  'plaguebound',
  'gamblers-soul',
  'featherlight',
  'iron-stomach',
  'silver-tongue',
  'empty-purse',
] as const;

export type GiftId = (typeof GIFTS)[number];

export const isGift = (id: string): id is GiftId => (GIFTS as readonly string[]).includes(id);
