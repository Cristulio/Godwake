import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { createGodwakeDelve } from '../../engine/delve';
import { setActiveRoller } from '../../engine/dice';
import { useCharacterStore } from '../../stores/characterStore';
import { useDelveStore } from '../../stores/delveStore';
import { makeHero } from '../../test/fight';
import type { RoomKind } from '../../types/delve';
import { CampRoom } from './CampRoom';

const hero = () => useCharacterStore.getState().character!;

function camp(kind: RoomKind) {
  setActiveRoller('camp-room');
  useCharacterStore.setState({ character: { ...makeHero('fighter', 1), hp: { max: 40, current: 10, temp: 0 } } });
  const delve = createGodwakeDelve(1), currentRoomIdx = delve.rooms.findIndex((r) => r.kind === kind);
  useDelveStore.setState({ delve: { ...delve, currentRoomIdx, currentRoomId: delve.rooms[currentRoomIdx].id, phase: 'in-room' } });
  render(<CampRoom room={delve.rooms[currentRoomIdx]} onContinue={() => {}} />);
}

describe('the camp', () => {
  beforeEach(() => camp('rest'));

  it('says how much a rest heals, and heals that', () => {
    expect(screen.getByText(/^Heal 20 HP/)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Rest'));
    expect(hero().hp.current).toBe(30);
    expect(screen.getByText(/\+20 HP/)).toBeInTheDocument();
    expect(document.querySelector('.open button.card')).toBeNull();
  });

  it('gives no way out between staking a piece and taking another', () => {
    fireEvent.click(screen.getByText('Gamble'));
    fireEvent.click(screen.getByText('Longsword'));
    expect(screen.getByText('Choose what you take for your Longsword')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Move on' })).toBeNull();
    fireEvent.click(document.querySelectorAll('.open button.card')[1]);
    expect(screen.getByText(/^Longsword is gone/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move on' })).toBeInTheDocument();
  });
});

it('only the camps between chapters have a caravan', () => {
  camp('camp');
  expect(screen.getByRole('button', { name: /Caravan/ })).toBeInTheDocument();
});
