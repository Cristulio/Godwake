import { describe, expect, it } from 'vitest';
import { makeHero } from '../../test/fight';
import { ALL_CONSUMABLES } from '../../content/items/consumables';
import { potionsOnSale } from '../items/potionsOnSale';
import { buyShopConsumables } from './shopPolicy';

const buys = (goldInPocket: number, chapter: number, patch = {}) => {
  const after = buyShopConsumables({ ...makeHero('fighter', 1), goldInPocket, inventory: [], ...patch }, chapter, ALL_CONSUMABLES);
  return { ids: after.inventory.map((ref) => ref.itemId), left: after.goldInPocket };
};

describe('what the simulated players buy to drink', () => {
  it('one potion of each kind when there is gold for all of them', () => {
    expect(buys(10000, 1)).toEqual({ ids: ['potion-of-healing', 'potion-of-strength', 'potion-of-stone', 'potion-of-clarity'], left: 10000 - 50 - 3 * 70 });
  });

  it('healing first, and never more than the gold reaches', () => {
    expect(buys(60, 1)).toEqual({ ids: ['potion-of-healing'], left: 10 });
    expect(buys(10, 1)).toEqual({ ids: [], left: 10 });
  });

  it('no more than 2 with Iron Stomach, and 30% dearer with the Cursed Coin', () => {
    expect(buys(10000, 1, { gift: 'iron-stomach' }).ids).toHaveLength(2);
    expect(buys(70, 1, { gift: 'cursed-coin' }).left).toBe(5);
  });
});

describe('what a merchant has to drink', () => {
  it('healing and one special potion, the same one whenever the hero comes back', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const [healing, special, ...rest] = potionsOnSale(`run-${i}`).map((p) => p.id);
      expect([healing, rest]).toEqual(['potion-of-healing', []]);
      expect(potionsOnSale(`run-${i}`)[1].id).toBe(special);
      seen.add(special);
    }
    expect([...seen].sort()).toEqual(['potion-of-clarity', 'potion-of-stone', 'potion-of-strength']);
  });
});
