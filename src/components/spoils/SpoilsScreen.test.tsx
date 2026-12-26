import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SpoilsScreen } from './SpoilsScreen';
import { useGameStore } from '../../stores/gameStore';
import { useCharacterStore } from '../../stores/characterStore';
import { createCharacter, STANDARD_ARRAY } from '../../engine/character/initialize';
import type { Character } from '../../types/character';
import type { LootSummary } from '../../stores/delveStore';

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
