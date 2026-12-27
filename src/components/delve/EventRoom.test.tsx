import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { EventRoom } from './EventRoom';
import { useCharacterStore } from '../../stores/characterStore';
import { useDelveStore } from '../../stores/delveStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { createCharacter } from '../../engine/character/initialize';
import { presetCreationInput } from '../../engine/character/defaultCharacter';
import type { DelveState, RoomSpec } from '../../types/delve';

function eventRoom(eventTemplateId: string, chapter: number): RoomSpec {
  return { id: `room-${eventTemplateId}`, kind: 'event', title: '', flavorText: '', eventTemplateId, chapter };
}

function enter(room: RoomSpec) {
  const onContinue = vi.fn();
  const onAmbush = vi.fn();
  const view = render(<EventRoom room={room} onContinue={onContinue} onAmbush={onAmbush} />);
  return { onContinue, onAmbush, leave: view.unmount };
}

const purse = () => useCharacterStore.getState().character!.goldInPocket;

describe('EventRoom', () => {
  beforeEach(() => {
    const fighter = createCharacter({ id: 'hero', ...presetCreationInput('fighter') });
    useCharacterStore.setState({
      character: { ...fighter, goldInPocket: 0, hp: { current: 30, max: 40, temp: 0 } },
    });
    useDelveStore.setState({ delve: { goldEarned: 0 } as unknown as DelveState });
  });
  afterEach(() => useSettingsStore.setState({ locale: 'en' }));

  it('a trip to the backpack does not offer the same event twice', () => {
    const room = eventRoom('drow-priestess-test', 4);
    const first = enter(room);
    fireEvent.click(screen.getByRole('button', { name: /refuse to pay/i }));
    expect(purse()).toBe(50);
    first.leave();

    const second = enter(room);
    expect(screen.queryByRole('button', { name: /refuse to pay/i })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /fight/i }));
    expect(second.onAmbush).toHaveBeenCalledWith(['drow-warrior', 'drow-crossbowman']);
    expect(second.onContinue).not.toHaveBeenCalled();
    expect(purse()).toBe(50);
  });

  it('gold from an event counts in the run summary, gold spent there does not', () => {
    const earned = () => useDelveStore.getState().delve!.goldEarned;
    const first = enter(eventRoom('drow-priestess-test', 4));
    fireEvent.click(screen.getByRole('button', { name: /refuse to pay/i }));
    expect(earned()).toBe(50);
    first.leave();

    const { character } = useCharacterStore.getState();
    useCharacterStore.setState({ character: { ...character!, goldInPocket: 60 } });
    enter({ ...eventRoom('drow-priestess-test', 4), id: 'later' });
    fireEvent.click(screen.getByRole('button', { name: /pay in gold/i }));
    expect(purse()).toBe(0);
    expect(earned()).toBe(50);
  });

  it('the next event room starts fresh', () => {
    const first = enter(eventRoom('drow-priestess-test', 4));
    fireEvent.click(screen.getByRole('button', { name: /refuse to pay/i }));
    first.leave();
    enter(eventRoom('eilistraee-shrine', 4));
    expect(screen.getByRole('button', { name: /take the silver figure/i })).toBeTruthy();
  });

  it('an option that costs HP shows the price and is blocked when it cannot be paid', () => {
    const { character } = useCharacterStore.getState();
    useCharacterStore.setState({ character: { ...character!, hp: { current: 10, max: 40, temp: 0 } } });
    enter(eventRoom('drow-priestess-test', 4));
    const cut = screen.getByRole<HTMLButtonElement>('button', { name: /pay in blood/i });
    expect(cut.disabled).toBe(true);
    expect(cut.textContent).toContain('Costs 10 HP. You only have 10.');
  });

  it('plays the whole room in Spanish: scene, options, outcome and rewards', () => {
    useSettingsStore.setState({ locale: 'es' });
    enter(eventRoom('dropped-ledger', 2));
    expect(screen.getByText(/hay un libro de cuentas tirado en la cuneta/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /venderlo por el papel/i }));
    expect(screen.getByText(/el comprador lo pesa y ni lo abre/i)).toBeTruthy();
    expect(screen.getByText('+6 de oro')).toBeTruthy();
  });
});
