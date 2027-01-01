import { describe, expect, it } from 'vitest';
import { getItem } from '../../content/items';
import type { ItemRef } from '../../schemas/item';
import { makeHero } from '../../test/fight';
import { setActiveRoller } from '../dice';
import { rollItem } from '../items/rollItem';
import { applyPlayerCondition } from '../combat/playerConditions';
import { computeAC } from '../character/derived';
import { equippedInventoryIndices } from '../character/equip';
import { restAtCamp, restHeals, slotsToStake, stakePiece, wear } from './camp';
import { chapterNumber, numberOf, raisePiece, slotsToRaise } from './hone';

const hero = makeHero('fighter', 5), plain = { ...hero, hp: { max: 200, current: 40, temp: 0 } };

describe('resting at a camp', () => {
  it('heals 50% of max HP, never above it, and gives everything back', () => {
    expect(restHeals(plain)).toBe(100);
    const tired = applyPlayerCondition({ ...plain, resources: { ...plain.resources, martialPointsRemaining: 0, secondWindAvailable: false } }, { name: 'poisoned', rounds: 3 });
    const rested = restAtCamp(tired);
    expect([rested.hp.current, rested.conditions, rested.resources.martialPointsRemaining, rested.resources.secondWindAvailable]).toEqual([140, [], hero.resources.martialPointsRemaining, true]);
    expect(restAtCamp({ ...plain, hp: { max: 200, current: 190, temp: 0 } }).hp.current).toBe(200);
  });
});

describe('the smith', () => {
  it('raises a piece to the best number of the chapter', () => {
    for (const chapter of [1, 5, 14]) {
      const raised = raisePiece(hero, 'mainHand', chapter);
      expect(numberOf(raised.equipped.mainHand)).toBe(chapterNumber(chapter));
      // The pack holds the same piece, so taking it off loses nothing.
      expect(raised.inventory.filter((ref) => ref === raised.equipped.mainHand)).toHaveLength(1);
    }
  });

  it('armor counts at once, and a piece that is already there is left alone', () => {
    const raised = raisePiece(hero, 'armor', 5);
    expect(computeAC(raised) - computeAC(hero)).toBe(chapterNumber(5));
    expect(slotsToRaise(raised, 5)).not.toContain('armor');
    expect(raisePiece(raised, 'armor', 5)).toBe(raised);
  });

  it('only weapons, shields and armor have a number', () => {
    const caster = makeHero('wizard', 5);
    expect(slotsToRaise(caster, 5)).toEqual(['mainHand']);
  });
});

describe('gambling a piece', () => {
  const ring = (rarity: 'green' | 'blue'): ItemRef => rollItem(setActiveRoller(4), { rarity, classId: 'fighter', depth: 5, kind: 'accessory' });

  it('takes the piece and offers 3 others of the same kind and rarity', () => {
    for (const piece of [ring('green'), ring('blue'), rollItem(setActiveRoller(2), { rarity: 'blue', classId: 'fighter', depth: 5, kind: 'weapon' })]) {
      const worn = wear(hero, piece), slot = slotsToStake(worn).find((s) => worn.equipped[s] === worn.inventory.at(-1))!;
      const staked = stakePiece(setActiveRoller(9), worn, slot, 5)!;
      expect(staked.character.equipped[slot]).toBeNull();
      expect(staked.character.inventory).toHaveLength(worn.inventory.length - 1);
      expect(staked.offer).toHaveLength(3);
      for (const ref of staked.offer) expect([getItem(ref.itemId).kind, ref.rolled?.rarity]).toEqual([getItem(piece.itemId).kind, piece.rolled?.rarity]);
    }
  });

  it('puts on what is taken', () => {
    const staked = stakePiece(setActiveRoller(9), hero, 'mainHand', 5)!;
    const after = wear(staked.character, staked.offer[1]);
    expect(Object.values(after.equipped)).toContainEqual(staked.offer[1]);
    expect(equippedInventoryIndices(after).size).toBeGreaterThan(0);
  });
});
