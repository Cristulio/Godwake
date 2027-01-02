import { expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { createGodwakeDelve } from '../../engine/delve';
import { useCharacterStore } from '../../stores/characterStore';
import { useDelveStore } from '../../stores/delveStore';
import { makeHero } from '../../test/fight';
import { Smith } from './Smith';

it('shows every piece worn, what it would be, and asks for gold only when it gets better', () => {
  const delve = createGodwakeDelve({ seed: 3, fullChain: true });
  const room = delve.rooms.find((r) => r.kind === 'camp' && r.chapter === 3)!;
  const fighter = makeHero('fighter', 5);
  useCharacterStore.setState({ character: { ...fighter, goldInPocket: 130, equipped: { ...fighter.equipped, offHand: { itemId: 'tollgate', level: 3 } } } });
  useDelveStore.setState({ delve: { ...delve, currentRoomIdx: delve.rooms.indexOf(room), currentRoomId: room.id, phase: 'in-room' } });
  render(<Smith room={room} />);

  const [sword, suit, shield] = [/Longsword/, /Chain Mail|Leather/, /Tollgate/].map((name) => screen.getByText(name).closest('article')!);
  expect(sword).toHaveTextContent(/Damage \d+ to \d+ \d+ to \d+/);
  expect(suit).toHaveTextContent(/Armor \d+ \d+/);
  expect(shield).toHaveTextContent(/already as good as it gets here/i);
  expect(shield.querySelector('button')).toBeNull();

  fireEvent.click(sword.querySelector('button')!);
  expect(useCharacterStore.getState().character).toMatchObject({ goldInPocket: 10, equipped: { mainHand: { itemId: 'longsword', level: 3 } } });
  expect(suit.querySelector('button')).toBeDisabled();
  expect(suit).toHaveTextContent(/120, you need 110 more/);
});
