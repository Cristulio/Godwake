import { beforeEach, describe, expect, it } from 'vitest';
import { buildPlayerCharacter, presetCreationInput } from '../engine/character/defaultCharacter';
import { isRelic } from '../content/relics';
import { useCharacterStore } from './characterStore';
import { useCombatStore } from './combatStore';
import { useDelveStore } from './delveStore';
import { SAVE_SLOT_KEY_PREFIX, useGameStore } from './gameStore';
import { useMetaStore } from './metaStore';
import { migrateV1ToV2 } from './persistMigration';
import { useScreenStore } from './screenStore';
import run from '../test/saves/0.10.0-run.json';
import town from '../test/saves/0.10.0-town.json';
import fight from '../test/saves/0.9-boss-fight.json';
import items from '../test/saves/0.11.0-run.json';
import gifts from '../test/saves/gifts-before-items-run.json';

/** Saves written by the versions people have, not made up here. `town` is the hero of `run` after dying in that very room. */
const load = (save: unknown) => {
  localStorage.setItem(`${SAVE_SLOT_KEY_PREFIX}1`, JSON.stringify(save));
  expect(useGameStore.getState().loadFromSlot(1).ok).toBe(true);
};
const hero = () => useCharacterStore.getState().character!;
const kit = (id: Parameters<typeof presetCreationInput>[0]) => buildPlayerCharacter(presetCreationInput(id));

beforeEach(() => {
  localStorage.clear();
  useMetaStore.getState().resetMeta();
  useScreenStore.setState({ paidBack: null });
});

describe('a save from before the new items', () => {
  it('in a run: the run ends in town and pays what dying there would have paid', () => {
    load(run);
    const paid = useScreenStore.getState().paidBack!;
    expect(paid.run).toBe(town.state.character.renown);
    expect(paid.run).toBeGreaterThan(100);
    expect(hero().renown).toBe(run.state.character.renown + paid.run + paid.relicRenown + paid.grove);
    expect(useDelveStore.getState().delve).toBeNull();
    expect(useCombatStore.getState().combat).toBeNull();
    expect(useScreenStore.getState().screen).toBe('hub');
  });

  it('the hero goes back to level 1 with the starting gear, and keeps what was bought for good', () => {
    load(run);
    expect(hero()).toMatchObject({ classId: 'paladin', level: 1, xp: 0, name: run.state.character.name, blessings: [] });
    expect(hero().equipped).toEqual(kit('paladin').equipped);
    expect(hero().permanentBonuses).toEqual(run.state.character.permanentBonuses);
    expect(hero().hp.max).toBe(kit('paladin').hp.max + (run.state.character.permanentBonuses.hp ?? 0));
    // All but Hardier Soul, which is no longer there and paid its 80 back.
    const { 'hardier-soul': _, ...kept } = run.state.unlockedUpgrades;
    expect(useMetaStore.getState().unlockedUpgrades).toEqual(kept);
    expect(useScreenStore.getState().paidBack?.grove).toBe(80);
    expect(useMetaStore.getState().chaptersCleared).toBe(run.state.chaptersCleared);
  });

  it('relics that are still in the game stay, under their new name, one of each kind on', () => {
    load(town);
    expect(useMetaStore.getState().ownedRelics).toEqual(['heartwood-talisman', 'bulwark-sigil', 'hammer-of-the-deep-forge', 'ring-of-the-restless-lich', 'the-last-oath', 'hunters-eye']);
    expect(useMetaStore.getState().equippedRelics).toEqual({ road: 'the-last-oath', blood: 'ring-of-the-restless-lich', blade: 'hunters-eye' });
    expect(new Set(hero().powerRelics)).toEqual(new Set(['the-last-oath', 'ring-of-the-restless-lich', 'hunters-eye']));
  });

  it('relics that are gone pay renown, and the card says how much', () => {
    load(town);
    // The Cascade gauntlets and the wand were common; the Staff only dropped in New Game+.
    expect(useScreenStore.getState().paidBack).toEqual({ run: 0, relics: 3, relicRenown: 150 + 150 + 300, grove: 80 });
    expect(hero().renown).toBe(town.state.character.renown + 600 + 80);
  });

  it('in the middle of a boss fight, from 0.9: the fight is gone and the town opens', () => {
    load(fight);
    expect(useCombatStore.getState().combat).toBeNull();
    expect(useScreenStore.getState().screen).toBe('hub');
    expect(hero().classId).toBe('bard');
    expect(hero().equipped).toEqual(kit('bard').equipped);
    expect(useScreenStore.getState().paidBack?.relics).toBe(0);
  });

  it('is converted once: what it became is read back as it is', () => {
    load(run);
    const before = { renown: hero().renown, relics: useMetaStore.getState().ownedRelics };
    useGameStore.getState().dismissPaidBack();
    useGameStore.getState().saveToSlot(1);
    useGameStore.getState().loadFromSlot(1);
    expect({ renown: hero().renown, relics: useMetaStore.getState().ownedRelics }).toEqual(before);
    expect(useScreenStore.getState().paidBack).toBeNull();
  });

  it('knows every relic the old game had', () => {
    const before = ['heartwood-talisman', 'bulwark-sigil', 'gauntlets-of-the-titan', 'cloak-of-the-nightwind', 'sages-diadem', 'hunters-eye', 'gauntlets-of-the-cascade', 'orb-of-streaming-fire', 'band-of-renewal', 'totem-of-the-self', 'reavers-chain', 'ironheart-brooch', 'duelists-whetstone', 'serpent-fang-ring', 'witchfire-wand', 'codex-of-the-veiled-star', 'hymnal-of-slow-mending', 'idol-of-the-threefold-hunt', 'avalanche-gauntlets', 'crom-faeyr', 'robe-of-vecna', 'ring-of-gaxx', 'carsomyr', 'blackrazor', 'staff-of-the-magi', 'wardstone-of-the-unbroken', 'mask-of-the-perfect-kill'];
    const after = migrateV1ToV2({ unlockedUpgrades: {}, character: structuredClone(town.state.character), ownedLegendaries: before });
    expect(before).toHaveLength(27);
    expect(after.ownedRelics).toHaveLength(18);
    expect(after.ownedRelics.every(isRelic)).toBe(true);
    expect(after.paidBack?.relics).toBe(9);
  });
});

describe('a run from 0.11, with the new items and the old blessings', () => {
  const old = items.state;

  it('goes on in the same room, with the same gear, HP, gold and level', () => {
    load(items);
    expect(useDelveStore.getState().delve?.currentRoomId).toBe(old.delve.currentRoomId);
    expect(useScreenStore.getState().screen).toBe('delve');
    const { equipped, level, goldInPocket, renown } = old.character;
    expect(hero()).toMatchObject({ classId: 'wizard', equipped, level, goldInPocket, renown, hp: old.character.hp });
    expect(hero().inventory).toEqual(old.character.inventory);
    expect(useMetaStore.getState().ownedRelics).toEqual(old.ownedRelics);
  });

  it('has a new blessing for each old one, no quirks, and the altar it had used stays used', () => {
    load(items);
    expect(old.character.blessings).toEqual(['mystras-surge', 'lathanders-mantle']);
    expect(hero().blessings).toEqual(['hecate-surge', 'eos-mantle']);
    expect(hero()).not.toHaveProperty('quirks');
    expect(hero()).not.toHaveProperty('campBoons');
    expect(useDelveStore.getState().delve?.altar?.taken).toEqual(['eos-mantle']);
    expect(useScreenStore.getState().paidBack).toBeNull();
  });

  it('can be finished: the next rooms, a camp and a fight all work', () => {
    load(items);
    const run = () => useDelveStore.getState();
    run().advanceRoom();
    const next = run().delve!.rooms.findIndex((r) => r.kind === 'camp' && r.chapter === 4);
    useDelveStore.setState({ delve: { ...run().delve!, currentRoomIdx: next, currentRoomId: run().delve!.rooms[next].id, phase: 'in-room' } });
    run().visitSmith('mainHand');
    expect([hero().equipped.mainHand?.level, run().delve?.camp?.did]).toEqual([4, 'smith']);
  });
});

it('a run with gifts but the old items, from before the two met, ends in town and is paid', () => {
  load(gifts);
  const paid = useScreenStore.getState().paidBack!;
  expect(paid.run).toBeGreaterThan(100);
  expect(useDelveStore.getState().delve).toBeNull();
  expect(hero()).toMatchObject({ classId: 'fighter', level: 1, blessings: [], renown: gifts.state.character.renown + paid.run + paid.relicRenown });
  expect(hero().gift).toBeUndefined();
  expect(hero().equipped).toEqual(kit('fighter').equipped);
  expect(hero().born).toEqual(kit('fighter').born);
});
