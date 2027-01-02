import { beforeEach, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createGodwakeDelve } from '../../engine/delve';
import { setActiveRoller } from '../../engine/dice';
import { useCharacterStore } from '../../stores/characterStore';
import { useDelveStore } from '../../stores/delveStore';
import { makeHero } from '../../test/fight';
import { dress } from '../../test/powers';
import type { RoomKind } from '../../types/delve';
import { CampRoom } from './CampRoom';
import { WareShelves } from './WareShelves';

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
    expect(screen.getByText('Choose what you take for Longsword')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Move on' })).toBeNull();
    fireEvent.click(document.querySelectorAll('.open button.card')[1]);
    expect(screen.getByText(/^Longsword is gone/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move on' })).toBeInTheDocument();
  });
});

describe('the camp with the Hammer of the Deep Forge', () => {
  const smith = () => screen.getByText('Visit the smith').closest('button');
  const withHammer = () => {
    camp('rest');
    act(() => useCharacterStore.setState({ character: dress(hero(), 'hammer-of-the-deep-forge') }));
  };

  it('still has its free smith after a rest, once', () => {
    withHammer();
    fireEvent.click(screen.getByText('Rest'));
    expect(screen.getByText(/the smith still improves 1 piece/)).toBeInTheDocument();
    fireEvent.click(smith()!);
    fireEvent.click(screen.getByText('Longsword'));
    expect(screen.getByText('Longsword is better now.')).toBeInTheDocument();
    expect(smith()).toBeNull();
  });

  it('names the right piece after a gamble and a free visit', () => {
    withHammer();
    fireEvent.click(screen.getByText('Gamble'));
    fireEvent.click(screen.getByText('Longsword'));
    fireEvent.click(document.querySelectorAll('.open button.card')[1]);
    fireEvent.click(smith()!);
    fireEvent.click(document.querySelector('.fork-more button.card')!);
    expect(screen.getByText(/^Longsword is gone/)).toBeInTheDocument();
  });
});

it('a hero who may not heal any further is not told their HP is full', () => {
  camp('rest');
  act(() => useCharacterStore.setState({ character: { ...hero(), gift: 'berserkers-patience', hp: { max: 40, current: 30, temp: 0 } } }));
  expect(screen.queryByText(/Your HP is full/)).toBeNull();
  expect(screen.getByText(/You can't heal any more than this/)).toBeInTheDocument();
});

it('sells no potion to a hero who can carry no more, and says why', () => {
  camp('camp');
  const full = { ...dress(hero(), 'iron-stomach'), goldInPocket: 999, inventory: [{ itemId: 'potion-of-healing' }, { itemId: 'potion-of-healing' }] };
  act(() => useCharacterStore.setState({ character: full }));
  const { delve } = useDelveStore.getState();
  render(<WareShelves room={delve!.rooms[delve!.currentRoomIdx]} />);
  const buy = screen.getAllByRole('button', { name: "You can't carry more potions." });
  expect(buy.length).toBeGreaterThan(0);
  buy.forEach((button) => expect(button).toBeDisabled());
});

it('only the camps between chapters have a caravan', () => {
  camp('camp');
  expect(screen.getByRole('button', { name: /Caravan/ })).toBeInTheDocument();
});
