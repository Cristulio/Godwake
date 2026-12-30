import { describe, expect, it } from 'vitest';
import { makeHero } from '../../test/fight';
import { dress } from '../../test/powers';
import { blessingsAtShrine, canSkipRoom, canSteal, freeUpgradesAtCamp, itemsToChooseFrom, mapShowsItems, merchantPrice, skipRoom, steal } from './roadRelics';

const plain = makeHero('fighter', 3);

describe('the relics of the road', () => {
  it('Idol of the Threefold Hunt: 4 items to choose from', () => {
    expect([itemsToChooseFrom(plain), itemsToChooseFrom(dress(plain, 'idol-of-the-threefold-hunt'))]).toEqual([3, 4]);
  });

  it('Hammer of the Deep Forge: 1 free upgrade at each camp', () => {
    expect([freeUpgradesAtCamp(plain), freeUpgradesAtCamp(dress(plain, 'hammer-of-the-deep-forge'))]).toEqual([0, 1]);
  });

  it('Codex of the Veiled Star: the map shows the items', () => {
    expect([mapShowsItems(plain), mapShowsItems(dress(plain, 'codex-of-the-veiled-star'))]).toEqual([false, true]);
  });

  it('The Last Oath: 2 blessings at the first shrine', () => {
    const sworn = dress(plain, 'the-last-oath');
    expect([blessingsAtShrine(sworn, 0), blessingsAtShrine(sworn, 1), blessingsAtShrine(plain, 0)]).toEqual([2, 1, 1]);
  });

  it('Cloak of the Nightwind: skips a room once a chapter', () => {
    const cloaked = dress(plain, 'cloak-of-the-nightwind');
    const once = skipRoom(cloaked, 1);
    expect([canSkipRoom(cloaked, 1), canSkipRoom(once, 1), canSkipRoom(once, 2)]).toEqual([true, false, true]);
    expect(canSkipRoom(skipRoom(once, 2), 1)).toBe(false);
    expect(skipRoom(plain, 1)).toBe(plain);
  });

  it('Serpent Fang Ring: steals 1 item a run, and prices go up 25%', () => {
    const thief = dress(plain, 'serpent-fang-ring');
    const robbed = steal(thief, { itemId: 'dagger' });
    expect(robbed.inventory).toEqual([...thief.inventory, { itemId: 'dagger' }]);
    expect([merchantPrice(thief, 100), merchantPrice(robbed, 100)]).toEqual([100, 125]);
    expect(canSteal(robbed)).toBe(false);
    expect(steal(robbed, { itemId: 'dagger' })).toBe(robbed);
    expect(steal(plain, { itemId: 'dagger' })).toBe(plain);
  });
});
