import { describe, expect, it } from 'vitest';
import { POWER_GEAR } from '../../content/items/powers';
import type { ClassId } from '../../schemas/ids';
import { makeHero } from '../../test/fight';
import { dress } from '../../test/powers';
import { EQUIP_SLOTS, slotForItem, wear } from '../character/equip';
import { applyPlayerCondition } from '../combat/playerConditions';
import { restAtCamp, restHeals, slotsToStake, stakeOffer, stakePiece } from './camp';

const hero = makeHero('fighter', 5), plain = { ...hero, hp: { max: 200, current: 40, temp: 0 } };

describe('resting at a camp', () => {
  it('heals 50% of max HP, never above it, and gives everything back', () => {
    expect(restHeals(plain)).toBe(100);
    const tired = applyPlayerCondition({ ...plain, resources: { ...plain.resources, actionSurgeRemaining: 0, secondWindAvailable: false } }, { name: 'poisoned', rounds: 3 });
    const rested = restAtCamp(tired);
    expect([rested.hp.current, rested.conditions, rested.resources.actionSurgeRemaining, rested.resources.secondWindAvailable]).toEqual([140, [], hero.resources.actionSurgeRemaining, true]);
    expect(restAtCamp({ ...plain, hp: { max: 200, current: 190, temp: 0 } }).hp.current).toBe(200);
  });
});

describe('gambling a piece', () => {
  it('takes the piece and offers others for the same place, from the chapter of the old one', () => {
    for (const id of ['headsman', 'tollgate', 'the-tally', 'briar-coat', 'early-bird'] as const) {
      const worn = wear(dress(hero), { itemId: id, level: 4 }), slot = slotForItem(id)!;
      const { character, offer } = stakePiece(worn, slot, 'here')!;
      expect(character.equipped[slot]).toBeNull();
      expect(offer).toHaveLength(3);
      for (const ref of offer) expect([slotForItem(ref.itemId), ref.level, ref.itemId === id]).toEqual([slot, 4, false]);
    }
  });

  it('looking twice shows the same pieces, and another camp has others', () => {
    const at = (seed: string) => stakeOffer(hero, 'mainHand', seed).map((ref) => ref.itemId);
    expect(at('here')).toEqual(at('here'));
    expect(new Set(['a', 'b', 'c', 'd', 'e'].map((seed) => at(seed).join())).size).toBeGreaterThan(1);
  });

  it('always has at least 2 to choose from, for any hero and any piece with a power', () => {
    const classes: ClassId[] = ['fighter', 'barbarian', 'rogue', 'paladin', 'ranger', 'monk', 'wizard', 'druid', 'bard'];
    const few = classes.flatMap((id) => [...POWER_GEAR.values()].filter((gear) => gear.heroes.includes(id)).flatMap(({ item }) => {
      const worn = wear(makeHero(id, 5), { itemId: item.id, level: 2 }), slot = slotForItem(item.id)!;
      return stakeOffer(worn, slot, 'here').length < 2 ? [`${id} ${item.id}`] : [];
    }));
    expect(few).toEqual([]);
  });

  it('an empty place has nothing to stake', () => {
    expect(slotsToStake(hero, 'here')).toEqual(EQUIP_SLOTS.filter((slot) => hero.equipped[slot]));
    expect(stakePiece(hero, 'boots', 'here')).toBeNull();
  });
});
