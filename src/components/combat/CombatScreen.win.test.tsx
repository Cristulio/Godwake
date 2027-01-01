import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { makeHero, openFight } from '../../test/fight';
import { CombatScreen } from './CombatScreen';

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.useFakeTimers();
});
afterAll(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
afterEach(cleanup);

function over(status: 'player-victory' | 'player-defeat') {
  const { character, state } = openFight(makeHero('fighter'), ['goblin']);
  const onCombatResolved = vi.fn();
  render(<CombatScreen character={character} state={{ ...state, status }} onCombatResolved={onCombatResolved} leavesOnWin />);
  return onCombatResolved;
}

describe('the end of a fight', () => {
  it('a win moves on by itself, so Victory is only said once', () => {
    const resolved = over('player-victory');
    expect(screen.queryByText('Victory')).toBeNull();
    expect(resolved).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(2000));
    expect(resolved).toHaveBeenCalledTimes(1);
    expect(resolved).toHaveBeenCalledWith('victory');
  });

  it('a win in a wide window is as quick', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    const resolved = over('player-victory');
    act(() => void vi.advanceTimersByTime(2000));
    expect(resolved).toHaveBeenCalledWith('victory');
  });

  it('a defeat waits for the player', () => {
    const resolved = over('player-defeat');
    act(() => void vi.advanceTimersByTime(5000));
    expect(resolved).not.toHaveBeenCalled();
    act(() => screen.getByRole('button', { name: 'Close your eyes' }).click());
    expect(resolved).toHaveBeenCalledWith('defeat');
  });
});
