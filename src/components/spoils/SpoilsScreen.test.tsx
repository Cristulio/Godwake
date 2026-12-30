import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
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

const lootWithItem: LootSummary = {
  gold: 12,
  xp: 40,
  items: [
    {
      itemId: 'longsword',
      rolled: { baseId: 'longsword', rarity: 'green', affixes: ['honed'], enhancement: 0, name: 'Honed Longsword' },
    },
  ],
  renown: 3,
};

describe('SpoilsScreen — level-up is forced before the pack', () => {
  beforeEach(() => {
    useGameStore.setState({ combat: null, delve: null });
  });

  it('offers ONLY the level-up action — no pack bypass — when a level-up is owed', () => {
    // Level 3 carrying L4 XP (xpForLevel(4) = 1000) → a level-up is owed.
    useGameStore.setState({
      character: makeFighter({ level: 3, xp: 1000 }),
      lastLoot: lootWithItem,
    });

    render(<SpoilsScreen />);

    expect(screen.getByRole('button', { name: /level up/i })).toBeInTheDocument();
    // The pack would let the player walk around the level they're owed.
    expect(screen.queryByRole('button', { name: /open pack/i })).toBeNull();
  });

  it('keeps the pack shortcut when nothing is owed (normal spoils flow unchanged)', () => {
    useGameStore.setState({
      character: makeFighter({ level: 3, xp: 0 }),
      lastLoot: lootWithItem,
    });

    render(<SpoilsScreen />);

    expect(screen.getByRole('button', { name: /continue/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /open pack/i })).toBeInTheDocument();
  });

  it('puts a dropped piece straight on, and says so', () => {
    const drop = lootWithItem.items[0];
    const fighter = makeFighter({ level: 3, xp: 0 });
    useCharacterStore.setState({ character: { ...fighter, inventory: [...fighter.inventory, drop] } });
    useGameStore.setState({ lastLoot: lootWithItem });

    render(<SpoilsScreen />);
    fireEvent.click(screen.getByRole('button', { name: /^equip$/i }));

    expect(useCharacterStore.getState().character!.equipped.mainHand).toBe(drop);
    expect(screen.getByRole('button', { name: /^equipped$/i })).toBeDisabled();
  });
});

describe('SpoilsScreen: somebody is still breathing', () => {
  function fall() {
    const delve = createGodwakeDelve({ seed: 5 });
    const room = delve.rooms.find((r) => r.kind === 'combat')!;
    useGameStore.setState({ combat: null, character: makeFighter({ xp: 0, goldInPocket: 0 }) });
    useDelveStore.setState({
      pendingSpoilsRoom: room,
      lastLoot: { ...lootWithItem, gold: 0, xp: 0, items: [] },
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
