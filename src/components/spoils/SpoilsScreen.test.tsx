import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { SpoilsScreen } from './SpoilsScreen';
import { useGameStore } from '../../stores/gameStore';
import { useCharacterStore } from '../../stores/characterStore';
import { createGodwakeDelve } from '../../engine/delve';
import { readyFavours, survivorPay } from '../../engine/delve/bonds';
import { createCharacter, STANDARD_ARRAY } from '../../engine/character/initialize';
import type { Character } from '../../types/character';
import { useDelveStore, type LootSummary } from '../../stores/delveStore';

function makeFighter(extra: Partial<Character> = {}): Character {
  return {
    ...createCharacter({
      id: 'spoils-fighter',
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
      skillProficiencies: ['athletics', 'perception'],
    }),
    ...extra,
  };
}

const LOOT: LootSummary = { gold: 12, xp: 40, potions: ['potion-of-healing'], renown: 3 };

/** Won, in a room whose chest hasn't been opened. */
function withChest(taken?: number | null) {
  const delve = createGodwakeDelve({ seed: 5 });
  const room = delve.rooms.find((r) => r.kind === 'elite')!;
  const character = makeFighter({ level: 3, xp: 0, goldInPocket: 0 });
  useCharacterStore.setState({ character });
  useDelveStore.setState({
    pendingSpoilsRoom: room, lastLoot: LOOT,
    delve: { ...delve, currentRoomId: room.id, currentRoomIdx: delve.rooms.indexOf(room), chest: { roomId: room.id, items: [{ itemId: 'headsman', level: 1 }, { itemId: 'tollgate', level: 1 }], gold: 60, taken } },
  });
}

describe('SpoilsScreen', () => {
  beforeEach(() => {
    useGameStore.setState({ combat: null, delve: null });
  });

  it('offers only the level-up when one is owed', () => {
    // Level 3 carrying L4 XP (xpForLevel(4) = 1000) → a level-up is owed.
    useGameStore.setState({
      character: makeFighter({ level: 3, xp: 1000 }),
      lastLoot: LOOT,
    });

    render(<SpoilsScreen />);

    expect(screen.getByRole('button', { name: /level up/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /continue/i })).toBeNull();
  });

  it('the chest comes before the way on, and what is taken from it is worn', () => {
    vi.useFakeTimers();
    withChest();
    render(<SpoilsScreen />);
    expect(screen.queryByRole('button', { name: /continue|open the map/i })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /open the chest/i }));
    const wait = (ms: number) => { for (let t = 0; t < ms; t += 10) act(() => vi.advanceTimersByTime(10)); };
    fireEvent.keyDown(window, { key: 'Enter' });
    wait(3000);
    fireEvent.keyDown(window, { key: '2' });
    wait(3000);
    vi.useRealTimers();
    expect(useCharacterStore.getState().character!.equipped.offHand).toEqual({ itemId: 'tollgate', level: 1 });
    expect(screen.getByText('Tollgate')).toBeInTheDocument();
    expect(screen.getByText(/you're wearing it/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue|open the map/i })).toBeInTheDocument();
  });

  it('a chest that was left alone is not offered again', () => {
    withChest(null);
    render(<SpoilsScreen />);
    expect(screen.queryByRole('button', { name: /open the chest/i })).toBeNull();
    expect(screen.getByRole('button', { name: /continue|open the map/i })).toBeInTheDocument();
  });
});

describe('SpoilsScreen: somebody is still breathing', () => {
  function fall() {
    const delve = createGodwakeDelve({ seed: 5 });
    const room = delve.rooms.find((r) => r.kind === 'combat')!;
    useGameStore.setState({ combat: null, character: makeFighter({ xp: 0, goldInPocket: 0 }) });
    useDelveStore.setState({
      pendingSpoilsRoom: room,
      lastLoot: { ...LOOT, gold: 0, xp: 0, potions: [] },
      delve: { ...delve, currentRoomId: room.id, currentRoomIdx: delve.rooms.indexOf(room), survivor: { roomId: room.id, defId: 'goblin' } },
    });
    render(<SpoilsScreen />);
    return room;
  }
  const carryOn = () => screen.queryByRole('button', { name: /open the map|continue/i });

  it('waits for a decision, and a spared enemy owes a favour', () => {
    fall();
    expect(carryOn()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /let it go/i }));
    expect(carryOn()).toBeInTheDocument();
    expect(readyFavours(useGameStore.getState().delve!)).toEqual(['mob:goblin']);
  });

  it('a robbed enemy pays now and becomes a grudge', () => {
    const room = fall();
    fireEvent.click(screen.getByRole('button', { name: /take everything/i }));
    const { character, delve } = useGameStore.getState();
    expect(character!.goldInPocket).toBeGreaterThanOrEqual(survivorPay(room).gold);
    expect(delve!.bonds).toMatchObject([{ who: 'mob:goblin', as: 'foe' }]);
    expect(screen.queryByRole('button', { name: /let it go/i })).toBeNull();
  });

  it('a finished enemy is only experience', () => {
    fall();
    fireEvent.click(screen.getByRole('button', { name: /finish it/i }));
    expect(useGameStore.getState().character!.xp).toBeGreaterThan(0);
    expect(useGameStore.getState().delve!.bonds ?? []).toEqual([]);
  });
});
