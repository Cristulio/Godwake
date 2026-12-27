import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { RoomSpec } from '../../types/delve';
import { createCharacter } from '../../engine/character/initialize';
import { presetCreationInput } from '../../engine/character/defaultCharacter';
import { useCharacterStore } from '../../stores/characterStore';
import { EliteRoom } from './EliteRoom';

const room: RoomSpec = { id: 'elite-1', kind: 'elite', chapter: 1, title: '', flavorText: '', goldReward: 40, monsters: [{ defId: 'goblin', count: 1 }] };

function at(current: number) {
  const fighter = createCharacter({ id: 'hero', ...presetCreationInput('fighter') });
  useCharacterStore.setState({ character: { ...fighter, hp: { current, max: 40, temp: 0 } } });
  render(<EliteRoom room={room} />);
}

describe('EliteRoom: the price of running', () => {
  beforeEach(() => useCharacterStore.setState({ character: null }));

  it('names the whole blow while you can take it', () => {
    at(13);
    expect(screen.getByText('+20 gold. It hits you on the way out for 12 HP.')).toBeTruthy();
  });

  it('says it leaves you at 1 HP when the blow is all you have', () => {
    at(12);
    expect(screen.getByText('+20 gold. It hits you on the way out and leaves you at 1 HP.')).toBeTruthy();
  });
});
