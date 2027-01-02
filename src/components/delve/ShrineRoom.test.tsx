import { beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { DelveState, RoomSpec } from '../../types/delve';
import { createCharacter } from '../../engine/character/initialize';
import { presetCreationInput } from '../../engine/character/defaultCharacter';
import { useCharacterStore } from '../../stores/characterStore';
import { useDelveStore } from '../../stores/delveStore';
import { ShrineRoom } from './ShrineRoom';

const room = { id: 'shrine-1', kind: 'shrine', chapter: 1, title: 'The Last Candle', flavorText: '' } as unknown as RoomSpec;

const cards = () => [...document.querySelectorAll('.section-title ~ *')].map((e) => e.textContent);
const blessings = () => useCharacterStore.getState().character!.blessings;

/** What a page reload does: the save goes out and comes back as new objects. */
function reload() {
  cleanup();
  useDelveStore.setState((s) => ({ delve: structuredClone(s.delve) }));
  render(<ShrineRoom room={structuredClone(room)} onContinue={() => {}} />);
}

describe('ShrineRoom across a reload', () => {
  beforeEach(() => {
    const fighter = createCharacter({ id: 'hero', ...presetCreationInput('fighter') });
    useCharacterStore.setState({ character: { ...fighter, blessings: [], shrineTitheGold: 7, goldInPocket: 0 } });
    useDelveStore.setState({ delve: { goldEarned: 0, rooms: [room], currentRoomIdx: 0, phase: 'in-room' } as unknown as DelveState });
    render(<ShrineRoom room={room} onContinue={() => {}} />);
  });

  it('offers the same cards and pays the tithe once', () => {
    const offered = cards();
    expect(offered.length).toBeGreaterThan(1);
    reload();
    expect(cards()).toEqual(offered);
    expect(useCharacterStore.getState().character!.goldInPocket).toBe(7);
  });

  it('does not give a second blessing', () => {
    fireEvent.click(document.querySelector('.section-title ~ button')!);
    expect(blessings()).toHaveLength(1);
    reload();
    for (const b of screen.getAllByRole('button')) fireEvent.click(b);
    expect(blessings()).toHaveLength(1);
  });
});
