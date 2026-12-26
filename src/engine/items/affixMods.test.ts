import { describe, it, expect } from 'vitest';
import { createCharacter, STANDARD_ARRAY } from '../character/initialize';
import { computeAC, critRange } from '../character/derived';
import type { Character } from '../../types/character';
import type { ItemRef } from '../../schemas/item';
import { aggregateAffixMods, characterAffixMods, equippedAffixIds, swingAffixMods } from './affixMods';
import { setPieceRef } from './setGear';
import { getSetPiece } from '../../content/sets';

function fighter(): Character {
  return createCharacter({
    id: 't',
    name: 'Brick',
    raceId: 'human',
    classId: 'fighter',
    baseAbilityScores: {
      str: STANDARD_ARRAY[0],
      con: STANDARD_ARRAY[1],
      dex: STANDARD_ARRAY[2],
      wis: STANDARD_ARRAY[3],
      cha: STANDARD_ARRAY[4],
      int: STANDARD_ARRAY[5],
    },
    skillProficiencies: [],
  });
}

function rolled(itemId: string, affixes: string[]): ItemRef {
  return { itemId, rolled: { baseId: itemId, rarity: 'blue', affixes, name: `Rolled ${itemId}` } };
}

describe('aggregateAffixMods', () => {
  it('sums numeric channels and collects resists', () => {
    const mods = aggregateAffixMods(['cruel', 'honed', 'salamander', 'frostward']);
    expect(mods.damageBonus).toBe(2);
    expect(mods.attackBonus).toBe(1);
    expect(mods.resists).toEqual(expect.arrayContaining(['fire', 'cold']));
  });

  it('stacks the same channel across two affixes', () => {
    // Two damage affixes sum (gear is a deliberate, slot-limited choice).
    const mods = aggregateAffixMods(['cruel', 'cruel']);
    expect(mods.damageBonus).toBe(4);
  });

  it('ignores unknown affix ids', () => {
    expect(aggregateAffixMods(['nope']).damageBonus).toBe(0);
  });
});

describe('equippedAffixIds', () => {
  it('collects affixes across all equipped slots', () => {
    const c: Character = {
      ...fighter(),
      equipped: {
        mainHand: rolled('longsword', ['cruel']),
        offHand: null,
        armor: rolled('chain-mail', ['warded']),
      },
    };
    expect(equippedAffixIds(c).sort()).toEqual(['cruel', 'warded']);
  });
});

describe('affix application in derived stats', () => {
  it('a Warded armour affix raises AC by 1', () => {
    const base = fighter();
    const baseAC = computeAC({
      ...base,
      equipped: { mainHand: null, offHand: null, armor: { itemId: 'chain-mail' } },
    });
    const warded = computeAC({
      ...base,
      equipped: { mainHand: null, offHand: null, armor: rolled('chain-mail', ['warded']) },
    });
    expect(warded).toBe(baseAC + 1);
  });

  it('a Keen weapon affix widens the crit range to 19-20', () => {
    const base = fighter();
    expect(critRange(base)).toEqual([20]);
    const keen: Character = {
      ...base,
      equipped: { mainHand: rolled('longsword', ['keen']), offHand: null, armor: null },
    };
    expect(critRange(keen)).toEqual([19, 20]);
    expect(characterAffixMods(keen).critRangeBonus).toBe(1);
  });

  it('a Pristine affix grants AC only while at full HP', () => {
    const base = fighter();
    const armored = (hpFraction: number): Character => ({
      ...base,
      hp: { ...base.hp, current: Math.floor(base.hp.max * hpFraction) },
      equipped: { mainHand: null, offHand: null, armor: rolled('chain-mail', ['pristine']) },
    });
    const plain = computeAC({ ...base, equipped: { mainHand: null, offHand: null, armor: { itemId: 'chain-mail' } } });
    expect(computeAC(armored(1))).toBe(plain + 1); // full HP — bonus applies
    expect(computeAC(armored(0.4))).toBe(plain); // wounded — no bonus
  });

  it('a Stalwart affix grants AC only while bloodied', () => {
    const base = fighter();
    const armored = (hpFraction: number): Character => ({
      ...base,
      hp: { ...base.hp, current: Math.floor(base.hp.max * hpFraction) },
      equipped: { mainHand: null, offHand: null, armor: rolled('chain-mail', ['stalwart']) },
    });
    const plain = computeAC({ ...base, equipped: { mainHand: null, offHand: null, armor: { itemId: 'chain-mail' } } });
    expect(computeAC(armored(1))).toBe(plain); // full HP — no bonus
    expect(computeAC(armored(0.4))).toBe(plain + 2); // bloodied — +2 AC
  });
});

describe('swingAffixMods while two weapons are held', () => {
  const holding = (mainHand: ItemRef, offHand: ItemRef, ring1?: ItemRef): Character => ({
    ...fighter(),
    equipped: { mainHand, offHand, armor: null, ...(ring1 ? { ring1 } : {}) },
  });

  it('gives a two-hander its own premium on its own swings', () => {
    const c = holding(rolled('greataxe', ['cruel']), rolled('greatsword', ['mending']), rolled('iron-ring', ['savage']));
    // Cruel 2 reads as 3 on a two-hander, plus the ring's 1.
    expect(swingAffixMods(c, 'mainHand').damageBonus).toBe(4);
    expect(swingAffixMods(c, 'mainHand').regenPerTurn).toBe(0);
    expect(swingAffixMods(c, 'offHand').damageBonus).toBe(1);
    expect(swingAffixMods(c, 'offHand').regenPerTurn).toBe(6);
  });

  it('keeps a set weapon effect on that weapon, and still counts it toward the set', () => {
    const c = holding(setPieceRef(getSetPiece('shadowdancer-blade')!), rolled('dagger', []));
    c.equipped.helm = setPieceRef(getSetPiece('shadowdancer-cowl')!);
    expect(swingAffixMods(c, 'mainHand').critRangeBonus).toBe(1);
    expect(swingAffixMods(c, 'offHand').critRangeBonus).toBe(0);
    // Cowl 3 plus the two-piece bonus 5, whichever hand swings.
    expect(swingAffixMods(c, 'mainHand').sneakDamageBonus).toBe(8);
    expect(swingAffixMods(c, 'offHand').sneakDamageBonus).toBe(8);
  });
});
