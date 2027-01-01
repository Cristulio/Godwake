import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { RestRoom } from './RestRoom';
import { useCharacterStore } from '../../stores/characterStore';
import { useDelveStore } from '../../stores/delveStore';
import { createCharacter, STANDARD_ARRAY } from '../../engine/character/initialize';
import type { RoomSpec, DelveState } from '../../types/delve';
import type { Character } from '../../types/character';
import type { ItemRef } from '../../schemas/item';

const restRoom: RoomSpec = {
  id: 'rest-test',
  kind: 'rest',
  title: 'Quiet Alcove',
  flavorText: 'A guttering torch, a dry corner.',
  restType: 'short',
  chapter: 3,
};

/** A minimal in-room delve so the store-level rest gate is live. */
function freshDelve(): DelveState {
  return { restChoice: undefined, rooms: [restRoom], currentRoomIdx: 0 } as unknown as DelveState;
}

function makeWoundedFighter(): Character {
  const fighter = createCharacter({
    id: 'rest-fighter',
    name: 'Brick',
    raceId: 'human',
    classId: 'fighter',
    baseAbilityScores: {
      str: STANDARD_ARRAY[0],
      dex: STANDARD_ARRAY[2],
      con: STANDARD_ARRAY[1],
      int: STANDARD_ARRAY[5],
      wis: STANDARD_ARRAY[4],
      cha: STANDARD_ARRAY[3],
    },
    skillProficiencies: ['athletics', 'intimidation'],
  });
  const weapon: ItemRef = { itemId: 'longsword', level: 1 };
  return {
    ...fighter,
    hp: { ...fighter.hp, current: 1 },
    equipped: { ...fighter.equipped, mainHand: weapon },
  };
}

const REST = /^rest/i;
const HONE = /^work on your gear/i;

describe('RestRoom — rest, or work on the gear', () => {
  beforeEach(() => {
    useCharacterStore.setState({ character: makeWoundedFighter(), saveSeed: null });
    useDelveStore.setState({ delve: freshDelve() });
  });

  it('Rest still heals exactly Math.floor(hp.max * 0.7)', () => {
    const before = useCharacterStore.getState().character!;
    const expectedHeal = Math.floor(before.hp.max * 0.7);
    const expectedHp = Math.min(before.hp.max, before.hp.current + expectedHeal);

    render(<RestRoom room={restRoom} onContinue={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: REST }));

    expect(useCharacterStore.getState().character!.hp.current).toBe(expectedHp);
    expect(useDelveStore.getState().delve!.restChoice).toBe('rest');
  });

  it('working on a piece takes the place of resting, and brings it up to this chapter for nothing', () => {
    const before = useCharacterStore.getState().character!;
    render(<RestRoom room={restRoom} onContinue={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: HONE }));
    fireEvent.click(screen.getAllByRole('button', { name: /improve for free/i })[0]);

    const after = useCharacterStore.getState().character!;
    expect(after.equipped.mainHand).toEqual({ itemId: 'longsword', level: 3 });
    expect(after.goldInPocket).toBe(before.goldInPocket);
    // No heal taken.
    expect(after.hp.current).toBe(before.hp.current);
    expect(useDelveStore.getState().delve!.restChoice).toBe('hone');
  });

  it('the once-per-room gate lives on the delve store and survives a remount', () => {
    const { unmount } = render(<RestRoom room={restRoom} onContinue={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: REST }));
    const healedHp = useCharacterStore.getState().character!.hp.current;
    unmount();

    // Remount (as the backpack-trip unmount/remount would): the choice is locked,
    // no fresh heal button is offered, and a second resolve can't re-heal.
    render(<RestRoom room={restRoom} onContinue={() => {}} />);
    expect(screen.queryByRole('button', { name: REST })).toBeNull();
    expect(useCharacterStore.getState().character!.hp.current).toBe(healedHp);
  });

  it('clearing the gate (next room entry) re-arms the fork', () => {
    render(<RestRoom room={restRoom} onContinue={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: REST }));
    expect(useDelveStore.getState().delve!.restChoice).toBe('rest');

    // enterRoom clears restChoice; the gate re-arms.
    useDelveStore.setState({ delve: freshDelve() });
    expect(useDelveStore.getState().pickRestChoice('hone', 'mainHand')).toBe(true);
  });
});
