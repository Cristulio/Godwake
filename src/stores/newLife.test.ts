import { beforeEach, describe, expect, it } from 'vitest';
import { getBlessing, type BlessingId } from '../content/blessings';
import type { GiftId } from '../content/gifts';
import { POWER_GEAR } from '../content/items/powers';
import { createGodwakeDelve } from '../engine/delve';
import { numberOf } from '../engine/delve/hone';
import { setActiveRoller } from '../engine/dice';
import { dress } from '../test/powers';
import { makeHero } from '../test/fight';
import type { Character } from '../types/character';
import type { RoomKind } from '../types/delve';
import { useCharacterStore } from './characterStore';
import { useCombatStore } from './combatStore';
import { useDelveStore } from './delveStore';
import { useMetaStore } from './metaStore';
import { useScreenStore } from './screenStore';

const run = () => useDelveStore.getState(), char = () => useCharacterStore.getState().character!, delve = () => run().delve!;

function start(patch: Partial<Character> = {}) {
  setActiveRoller('new-life');
  useCharacterStore.setState({ character: { ...makeHero('fighter', 1), ...patch }, saveSeed: null });
  useCombatStore.setState({ combat: null });
  useMetaStore.setState({ unlockedUpgrades: {}, seenDialogueBeats: [], darkGambleWins: 0 });
  useScreenStore.setState({ screen: 'hub' });
  run().startDelve(createGodwakeDelve(1));
}
const choose = (gift: GiftId) => {
  start({ giftOffer: [gift, 'stonehide', 'featherlight'] });
  run().chooseGift(gift);
};
/** Stands in the first room of this kind. */
function standIn(kind: RoomKind) {
  const currentRoomIdx = delve().rooms.findIndex((r) => r.kind === kind);
  useDelveStore.setState({ delve: { ...delve(), currentRoomIdx, currentRoomId: delve().rooms[currentRoomIdx].id, phase: 'in-room' } });
}

beforeEach(() => start());

describe('the gift of a new life', () => {
  it('3 are on offer, one is taken, and there is no second one', () => {
    const [first, second] = char().giftOffer!;
    expect(char().giftOffer).toHaveLength(3);
    run().chooseGift(first);
    run().chooseGift(second);
    expect(char().gift).toBe(first);
  });

  it('one that is not on offer is not given', () => {
    start({ giftOffer: ['glassbone', 'stonehide', 'featherlight'] });
    run().chooseGift('old-soldier');
    expect(char().gift).toBeUndefined();
  });

  it('leaving the run brings back the same offer, and dying a new one', () => {
    const offer = char().giftOffer!;
    run().chooseGift(offer[0]);
    run().abandonDelve();
    run().startDelve(createGodwakeDelve(1));
    expect([char().gift, char().giftOffer]).toEqual([undefined, offer]);
    run().failDelve();
    expect(char().giftOffer).toBeUndefined();
    run().startDelve(createGodwakeDelve(1));
    expect(char().giftOffer).toHaveLength(3);
  });

  it('Bright Thread: 4 on offer', () => {
    start({ wheelturnerUnlocked: true });
    expect(char().giftOffer).toHaveLength(4);
  });

  it("Magpie's Eye: takes one of 3 items and wears it", () => {
    choose('magpies-eye');
    const { items } = delve().firstPick as { items: string[] };
    expect(items).toHaveLength(3);
    run().takeFirstPick(items[1]);
    expect(Object.values(char().equipped).map((ref) => ref?.itemId)).toContain(items[1]);
    expect(POWER_GEAR.has(items[1])).toBe(true);
    expect(delve().firstPick).toBeUndefined();
  });

  it('Empty Purse: takes one of 3 blessings', () => {
    choose('empty-purse');
    const { blessings } = delve().firstPick as { blessings: BlessingId[] };
    run().takeFirstPick(blessings[2]);
    expect(char().blessings).toEqual([blessings[2]]);
  });

  it('Old Soldier: goes straight to choosing the levels', () => {
    choose('old-soldier');
    expect(useScreenStore.getState().screen).toBe('level-up');
  });

  it('Cursed Coin: every merchant of the run asks 30% more', () => {
    choose('cursed-coin');
    standIn('shop');
    const before = char().goldInPocket;
    expect(run().purchaseFromMerchant('potion-of-healing').ok).toBe(true);
    expect(before - char().goldInPocket).toBe(65);
  });

  it('Iron Stomach: a third potion is not sold', () => {
    choose('iron-stomach');
    useCharacterStore.setState({ character: { ...char(), goldInPocket: 1000, inventory: [] } });
    standIn('shop');
    expect([1, 2, 3].map(() => run().purchaseFromMerchant('potion-of-healing').ok)).toEqual([true, true, false]);
    expect(char().goldInPocket).toBe(900);
  });
});

describe('a camp has time for one thing', () => {
  const hurt = () => useCharacterStore.setState({ character: { ...char(), hp: { max: 100, current: 10, temp: 0 } } });

  for (const kind of ['rest', 'camp'] as const) {
    it(`${kind}: resting closes the smith and the game`, () => {
      standIn(kind);
      hurt();
      run().restAtCamp();
      expect([char().hp.current, delve().camp?.did, delve().camp?.healed]).toEqual([60, 'rest', 50]);
      const after = char();
      run().restAtCamp();
      run().visitSmith('mainHand');
      run().stakeAtCamp('mainHand');
      expect(char()).toBe(after);
    });
  }

  it('the next camp starts afresh', () => {
    standIn('rest');
    run().restAtCamp();
    standIn('camp');
    hurt();
    run().restAtCamp();
    expect(char().hp.current).toBe(60);
  });

  it('the smith raises one piece', () => {
    standIn('camp');
    run().visitSmith('mainHand');
    expect([numberOf(char().equipped.mainHand), delve().camp?.did]).toEqual([1, 'smith']);
    run().visitSmith('armor');
    expect(numberOf(char().equipped.armor)).toBe(0);
  });

  it('Hammer of the Deep Forge: one piece for nothing, and still one thing to do', () => {
    useCharacterStore.setState({ character: dress(char(), 'hammer-of-the-deep-forge') });
    standIn('camp');
    run().visitSmith('mainHand');
    expect(delve().camp?.did).toBeUndefined();
    run().visitSmith('armor');
    expect(delve().camp?.did).toBe('smith');
    expect([numberOf(char().equipped.mainHand), numberOf(char().equipped.armor)]).toEqual([1, 1]);
  });

  it('a stake is gone for good, one of the 3 is taken, and it counts for the deed', () => {
    standIn('camp');
    const old = char().equipped.mainHand!;
    run().stakeAtCamp('mainHand');
    const { offer } = delve().camp!;
    expect([char().equipped.mainHand, offer?.length, useMetaStore.getState().darkGambleWins]).toEqual([null, 3, 1]);
    run().takeStake(2);
    run().takeStake(0);
    expect([delve().camp?.piece, delve().camp?.taken, delve().camp?.offer]).toEqual([old, offer![2], undefined]);
    expect(char().equipped.mainHand).toEqual(offer![2]);
  });
});

describe('the altar of a shrine', () => {
  it('offers 3 of different gods, keeps them, and gives one', () => {
    standIn('shrine');
    run().openAltar();
    const { options } = delve().altar!;
    expect(options).toHaveLength(3);
    expect(new Set(options.flatMap((id) => getBlessing(id).gods)).size).toBe(3);
    run().openAltar();
    expect(delve().altar!.options).toBe(options);
    run().takeBlessing(options[0]);
    run().takeBlessing(options[0]);
    expect([char().blessings, delve().altar!.taken]).toEqual([[options[0]], [options[0]]]);
  });
});
