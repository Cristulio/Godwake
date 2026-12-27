import { describe, it, expect, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { LibraryScreen } from './LibraryScreen';
import { useGameStore } from '../../stores/gameStore';
import { useDelveStore } from '../../stores/delveStore';
import { useScreenStore } from '../../stores/screenStore';
import { presetCreationInput } from '../../engine/character/defaultCharacter';
import { createGodwakeDelve } from '../../engine/delve';

describe('leaving the tower', () => {
  beforeEach(() => {
    useGameStore.getState().startNewGame('library');
    useGameStore.getState().commitCharacterCreation(presetCreationInput('fighter'));
    useScreenStore.setState({ screen: 'codex' });
  });

  it('goes home to Wakeford between runs', () => {
    useDelveStore.setState({ delve: null });
    render(<LibraryScreen />);
    fireEvent.click(screen.getByRole('button', { name: /wakeford/i }));
    expect(useScreenStore.getState().screen).toBe('hub');
  });

  it('goes back to the death screen when a death is still waiting there', () => {
    useDelveStore.setState({ delve: { ...createGodwakeDelve({ seed: 1 }), phase: 'failed' } });
    useScreenStore.setState({ postmortem: { killerName: 'Goblin', killerDefId: 'goblin', crit: false, unspent: [] } });
    render(<LibraryScreen />);
    expect(screen.getByRole('heading', { name: 'Goblin' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(useScreenStore.getState().screen).toBe('delve');
    expect(useDelveStore.getState().delve?.phase).toBe('failed');
  });
});
