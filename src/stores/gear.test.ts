import { beforeEach, describe, expect, it } from 'vitest';
import { POWER_GEAR } from '../content/items/powers';
import { createGodwakeDelve } from '../engine/delve';
import { setActiveRoller } from '../engine/dice';
import { buyPrice, offerItems, tradeIn } from '../engine/items';
import { makeHero } from '../test/fight';
import { dress } from '../test/powers';
import type { Character } from '../types/character';
import type { RoomSpec } from '../types/delve';
import { useCharacterStore } from './characterStore';
import { offerSeed, relicOffer, stallOf, useDelveStore } from './delveStore';
import { useMetaStore } from './metaStore';
import { useScreenStore } from './screenStore';

const RUN = createGodwakeDelve({ seed: 8, elitesEnabled: true, fullChain: true });
const run = () => useDelveStore.getState();
const delve = () => run().delve!;
const hero = () => useCharacterStore.getState().character!;
const roomOf = (kind: RoomSpec['kind'], chapter = 3) => RUN.rooms.find((r) => r.kind === kind && r.chapter === chapter)!;

function enter(kind: RoomSpec['kind'], chapter = 3, character: Character = makeHero('fighter', 5)): RoomSpec {
  const room = roomOf(kind, chapter);
  useCharacterStore.setState({ character: { ...character, goldInPocket: character.goldInPocket || 1000 } });
  useDelveStore.setState({ delve: { ...RUN, currentRoomIdx: RUN.rooms.indexOf(room), currentRoomId: room.id, visitedRoomIds: [room.id], phase: 'in-room' }, lastLoot: null, pendingSpoilsRoom: null, purchasedShopKeys: {} });
  return room;
}

beforeEach(() => {
  setActiveRoller('gear');
  useMetaStore.setState({ ownedRelics: [], equippedRelics: {}, setsWorn: [], chaptersCleared: 0, seenTutorials: [] });
  useScreenStore.setState({ tutorialQueue: [] });
});

describe('the chest', () => {
  it('is left by elites and bosses, and not by everybody', () => {
    for (const kind of ['elite', 'boss', 'combat'] as const) {
      run().resolveRoomVictory(enter(kind));
      expect(delve().chest?.items.length ?? 0, kind).toBe(kind === 'combat' ? 0 : 3);
    }
  });

  it('has what the Codex said it would', () => {
    for (const kind of ['elite', 'boss'] as const) {
      const room = enter(kind);
      const told = offerItems(hero(), { seed: offerSeed(delve(), room.id), chapter: 3, count: 3, boss: kind === 'boss' });
      run().resolveRoomVictory(room);
      expect(delve().chest!.items).toEqual(told);
    }
  });

  it('holds four with the Idol', () => {
    run().resolveRoomVictory(enter('elite', 3, dress(makeHero('fighter', 5), 'idol-of-the-threefold-hunt')));
    expect(delve().chest!.items).toHaveLength(4);
  });

  it('gives one thing, once: it goes on, and the old one turns into gold', () => {
    run().resolveRoomVictory(enter('elite'));
    const { items } = delve().chest!, before = hero();
    run().takeFromChest(1);
    const slot = (['mainHand', 'offHand', 'helm', 'armor', 'boots'] as const).find((s) => hero().equipped[s]?.itemId === items[1].itemId)!;
    expect(hero().equipped[slot]).toEqual(items[1]);
    expect(hero().goldInPocket).toBe(before.goldInPocket + (before.equipped[slot] ? tradeIn(before.equipped[slot]) : 0));
    expect(delve().chest!.taken).toBe(1);
    const after = hero();
    run().takeFromChest(0);
    run().takeFromChest(null);
    expect(hero()).toBe(after);
  });

  it('or its gold', () => {
    run().resolveRoomVictory(enter('elite'));
    const { goldInPocket, equipped } = hero();
    run().takeFromChest(null);
    expect(hero().goldInPocket).toBe(goldInPocket + delve().chest!.gold);
    expect(hero().equipped).toEqual(equipped);
  });

  it('from an event holds as many as it promised, and a third of the gold for each', () => {
    const room = enter('event');
    run().leaveChest(room, { count: 1, place: 'weapon' });
    expect(delve().chest!.items.map((r) => POWER_GEAR.get(r.itemId)!.place)).toEqual(['weapon']);
    const one = delve().chest!.gold;
    run().leaveChest(room, { count: 3 });
    expect(delve().chest!.items).toHaveLength(3);
    expect(delve().chest!.gold).toBe(3 * one);
  });

  it('a whole set is remembered for the achievements', () => {
    enter('elite', 3, dress(makeHero('fighter', 5), 'warlords-panoply-head', 'warlords-panoply-body'));
    useDelveStore.setState({ delve: { ...delve(), chest: { roomId: delve().currentRoomId!, items: [{ itemId: 'warlords-panoply-boots', level: 3 }], gold: 10 } } });
    run().takeFromChest(0);
    expect(useMetaStore.getState().setsWorn).toEqual(['warlords-panoply']);
  });
});

describe('the merchant', () => {
  it('sells three items, each once, and the others stay the same', () => {
    const room = enter('shop');
    const stall = stallOf(delve(), hero(), room), gold = hero().goldInPocket;
    expect(stall).toHaveLength(3);
    const cost = buyPrice(hero(), stall[0]);
    expect(run().takeFromMerchant(0)).toBe(true);
    expect(hero().goldInPocket).toBeGreaterThanOrEqual(gold - cost);
    expect(stallOf(delve(), hero(), room)).toEqual(stall);
    expect(run().takeFromMerchant(0)).toBe(false);
  });

  it('does not sell on credit, and does not let anybody steal without the ring', () => {
    enter('shop');
    useCharacterStore.setState({ character: { ...hero(), goldInPocket: 10 } });
    expect([run().takeFromMerchant(0), run().takeFromMerchant(0, true), run().buyRelic()]).toEqual([false, false, false]);
    expect(hero().goldInPocket).toBe(10);
  });

  it('is robbed once a run with the Serpent-Fang Ring, and charges more from then on', () => {
    const room = enter('shop', 3, dress(makeHero('fighter', 5), 'serpent-fang-ring'));
    const stall = stallOf(delve(), hero(), room), before = buyPrice(hero(), stall[1]);
    const gold = hero().goldInPocket;
    expect(run().takeFromMerchant(0, true)).toBe(true);
    expect(hero().goldInPocket).toBeGreaterThanOrEqual(gold);
    expect(run().takeFromMerchant(1, true)).toBe(false);
    expect(buyPrice(hero(), stall[1])).toBe(before * 1.25);
  });

  it('has relics only once they have opened, sells one for good, and it goes on if its place is free', () => {
    const selling = (chapters: number) => {
      useMetaStore.setState({ chaptersCleared: chapters });
      return RUN.rooms.filter((r) => r.kind === 'shop').filter((room) => relicOffer({ ...RUN }, makeHero('fighter', 5), room)).length;
    };
    expect(selling(4)).toBe(0);
    const many = Array.from({ length: 40 }, (_, seed) => seed).find((seed) => {
      useMetaStore.setState({ chaptersCleared: 5 });
      return relicOffer({ ...RUN, seed }, makeHero('fighter', 5), roomOf('shop')) !== null;
    })!;
    const room = enter('shop');
    useDelveStore.setState({ delve: { ...delve(), seed: many } });
    useCharacterStore.setState({ character: { ...hero(), goldInPocket: 2000 } });
    const sale = relicOffer(delve(), hero(), room)!;
    expect(run().buyRelic()).toBe(true);
    expect(hero().goldInPocket).toBe(2000 - sale.cost);
    expect(useMetaStore.getState().ownedRelics).toEqual([sale.id]);
    expect(hero().powerRelics).toEqual([sale.id]);
    expect(run().buyRelic()).toBe(false);
  });
});

describe('the smith at camp', () => {
  it('raises as many pieces as the hero can pay', () => {
    enter('camp', 3);
    useCharacterStore.setState({ character: { ...hero(), goldInPocket: 180 } });
    expect([run().raiseItem('mainHand'), run().raiseItem('offHand')]).toEqual([true, true]);
    expect(hero().equipped).toMatchObject({ mainHand: { itemId: 'longsword', level: 3 }, offHand: { itemId: 'shield', level: 3 } });
    expect(hero().goldInPocket).toBe(0);
    expect([run().raiseItem('armor'), run().raiseItem('mainHand'), run().raiseItem('boots')]).toEqual([false, false, false]);
  });

  it('asks nothing for the first one with the Hammer of the Deep Forge', () => {
    enter('camp', 3, dress(makeHero('fighter', 5), 'hammer-of-the-deep-forge'));
    const gold = hero().goldInPocket;
    run().raiseItem('mainHand');
    expect(hero().goldInPocket).toBe(gold);
    run().raiseItem('offHand');
    expect(hero().goldInPocket).toBe(gold - 90);
  });

  it('in an alcove it takes the place of resting', () => {
    enter('rest', 3, { ...makeHero('fighter', 5), hp: { current: 10, max: 40, temp: 0 } });
    expect(run().pickRestChoice('hone', 'mainHand')).toBe(true);
    expect(hero().equipped.mainHand).toEqual({ itemId: 'longsword', level: 3 });
    expect(hero().hp.current).toBe(10);
    expect(run().pickRestChoice('rest')).toBe(false);
  });
});

describe('the Cloak of the Nightwind', () => {
  it('walks past one room a chapter, without its fight or its pay, and never past a boss', () => {
    const start = RUN.rooms.find((r) => r.kind === 'combat' && (r.next ?? []).length > 0 && r.chapter === 1)!;
    useCharacterStore.setState({ character: dress(makeHero('fighter', 1), 'cloak-of-the-nightwind') });
    useDelveStore.setState({ delve: { ...RUN, currentRoomIdx: RUN.rooms.indexOf(start), currentRoomId: start.id, visitedRoomIds: [start.id], phase: 'between-rooms' } });
    const { goldInPocket, xp } = hero();
    run().skipRoom(start.next![0]);
    expect(delve()).toMatchObject({ currentRoomId: start.next![0], phase: 'between-rooms' });
    expect(hero()).toMatchObject({ goldInPocket, xp });
    const here = delve().rooms.find((r) => r.id === start.next![0])!;
    run().skipRoom(here.next![0]);
    expect(delve().currentRoomId).toBe(here.id);

    const boss = roomOf('boss', 2), before = RUN.rooms.find((r) => r.next?.includes(boss.id))!;
    useDelveStore.setState({ delve: { ...RUN, currentRoomIdx: RUN.rooms.indexOf(before), currentRoomId: before.id, phase: 'between-rooms' } });
    run().skipRoom(boss.id);
    expect(delve().currentRoomId).toBe(before.id);
  });
});
