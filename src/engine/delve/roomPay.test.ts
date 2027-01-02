import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { restHeals } from './camp';
import { useCharacterStore } from '../../stores/characterStore';
import { useDelveStore } from '../../stores/delveStore';
import { useMetaStore } from '../../stores/metaStore';
import { isFeatureUnlocked } from '../progression/unlocks';
import type { DelveState, RoomSpec } from '../../types/delve';
import { buildPlayerCharacter, presetCreationInput } from '../character/defaultCharacter';
import { setActiveRoller } from '../dice';
import { createGodwakeDelve } from './createDelve';
import { eliteToll, fightGold, prizeOf } from './roomPay';

const HERO = { ...buildPlayerCharacter(presetCreationInput('fighter')), hp: { max: 80, current: 30, temp: 0 } };
const RUN = createGodwakeDelve({ seed: 4, elitesEnabled: true, fullChain: true });
const inRoom = (room: RoomSpec): DelveState => ({ ...RUN, ascensionLevel: 2, currentRoomIdx: RUN.rooms.indexOf(room), currentRoomId: room.id, phase: 'in-room' });

describe('what the map promises is what a win pays', () => {
  const before = useMetaStore.getState();
  beforeEach(() => useMetaStore.setState({ chaptersCleared: 11, delveCount: 20 }));
  afterEach(() => useMetaStore.setState(before, true));

  it.each(['combat', 'elite', 'boss'] as const)('%s', (kind) => {
    for (const chapter of [1, 7]) {
      const room = RUN.rooms.find((r) => r.kind === kind && r.chapter === chapter)!;
      const meta = useMetaStore.getState();
      const { gold, xp, chance, items } = prizeOf(inRoom(room), HERO, room, isFeatureUnlocked('relics', meta));
      const wins = 600;
      const seen = { potion: 0, relic: 0 };
      for (let i = 0; i < wins; i++) {
        setActiveRoller(`pay-${kind}-${i}`);
        useCharacterStore.setState({ character: HERO });
        useMetaStore.setState({ ownedRelics: [], equippedRelics: {} });
        useDelveStore.setState({ delve: inRoom(room), pendingSpoilsRoom: null, lastLoot: null });
        useDelveStore.getState().resolveRoomVictory(room);
        const loot = useDelveStore.getState().lastLoot!;
        expect(loot.xp).toBe(xp);
        expect(loot.gold).toBeGreaterThanOrEqual(gold[0]);
        expect(loot.gold).toBeLessThanOrEqual(gold[1]);
        expect(useDelveStore.getState().delve!.chest?.items.length ?? 0).toBe(items);
        if (loot.potions.length > 0) seen.potion++;
        if (loot.relic) seen.relic++;
      }
      for (const k of ['potion', 'relic'] as const) expect(Math.abs((100 * seen[k]) / wins - chance[k]), `${kind} ch${chapter} ${k}`).toBeLessThan(7);
    }
  });
});

it('from chapter 5 on a fight pays half, and what a grudge carries stays whole', () => {
  const pay = (chapter: number) => fightGold(HERO, { ...RUN.rooms[0], chapter, goldReward: 100 }, 20, 30);
  expect([pay(4), pay(5), pay(14)]).toEqual([150, 90, 90]);
});

describe('the other rooms', () => {
  it('an elite takes the blow it announced', () => {
    const room = RUN.rooms.find((r) => r.kind === 'elite')!;
    for (const current of [30, 24, 5]) {
      const hero = { ...HERO, hp: { ...HERO.hp, current } };
      const { blow, spared } = eliteToll(hero, room);
      useCharacterStore.setState({ character: hero });
      useDelveStore.setState({ delve: inRoom(room), pendingSpoilsRoom: null });
      useDelveStore.getState().pickEliteChoice('gold');
      const after = useCharacterStore.getState().character!.hp.current;
      expect(after).toBe(current - blow);
      expect(spared).toBe(after === 1);
    }
  });

  it('a rest heals what it says', () => {
    const room = RUN.rooms.find((r) => r.kind === 'rest')!;
    for (const current of [10, 50, 80]) {
      const hero = { ...HERO, hp: { ...HERO.hp, current } };
      useCharacterStore.setState({ character: hero });
      useDelveStore.setState({ delve: inRoom(room) });
      useDelveStore.getState().restAtCamp();
      expect(useCharacterStore.getState().character!.hp.current).toBe(current + restHeals(hero));
    }
  });
});
