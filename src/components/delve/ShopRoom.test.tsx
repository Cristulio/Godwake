import { beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { getItem } from '../../content/items';
import { createGodwakeDelve } from '../../engine/delve';
import { stallOf, useDelveStore } from '../../stores/delveStore';
import { useCharacterStore } from '../../stores/characterStore';
import { useMetaStore } from '../../stores/metaStore';
import { makeHero } from '../../test/fight';
import { dress } from '../../test/powers';
import type { Character } from '../../types/character';
import { ShopRoom } from './ShopRoom';

const RUN = createGodwakeDelve({ seed: 3, fullChain: true });
const SHOPS = RUN.rooms.filter((r) => r.kind === 'shop');
const hero = () => useCharacterStore.getState().character!;

function visit(k: number, character: Character = makeHero('fighter', 5), gold = 9999) {
  const room = SHOPS[k];
  useCharacterStore.setState({ character: { ...character, goldInPocket: gold } });
  useDelveStore.setState({ delve: { ...RUN, currentRoomIdx: RUN.rooms.indexOf(room), currentRoomId: room.id, phase: 'in-room' }, purchasedShopKeys: {} });
  return { room, ...render(<ShopRoom room={room} onContinue={() => {}} />) };
}
const shelf = (title: RegExp) => screen.getByRole('heading', { name: title, level: 2 }).closest('section')!;

beforeEach(() => {
  cleanup();
  useMetaStore.setState({ ownedRelics: [], equippedRelics: {}, chaptersCleared: 0 });
});

describe('the merchant', () => {
  it('has three items with their price, what each one changes and what goes away for it', () => {
    const { room } = visit(0);
    const cards = within(shelf(/^items$/i)).getAllByRole('article');
    expect(cards).toHaveLength(3);
    const stall = stallOf(useDelveStore.getState().delve!, hero(), room);
    cards.forEach((card, i) => {
      expect(card).toHaveTextContent(getItem(stall[i].itemId).name);
      expect(card).toHaveTextContent(/buy for \d+/i);
      expect(card).toHaveTextContent(/Damage|Armor|HP/);
    });
  });

  it('puts what is bought on the hero, and keeps it sold after leaving and coming back', () => {
    const { room, unmount } = visit(0);
    const [first] = stallOf(useDelveStore.getState().delve!, hero(), room);
    fireEvent.click(within(shelf(/^items$/i)).getAllByRole('button', { name: /buy for/i })[0]);
    expect(Object.values(hero().equipped).some((r) => r?.itemId === first.itemId)).toBe(true);
    unmount();
    render(<ShopRoom room={room} onContinue={() => {}} />);
    expect(within(shelf(/^items$/i)).getAllByRole('button', { name: /sold/i })).toHaveLength(1);
  });

  it('says how much is missing', () => {
    visit(0, undefined, 1);
    for (const button of within(shelf(/^items$/i)).getAllByRole('button')) {
      expect(button).toBeDisabled();
      expect(button).toHaveTextContent(/\d+, you need \d+ more/i);
    }
  });

  it('can be robbed once, with the ring and not without it', () => {
    visit(0);
    expect(screen.queryByRole('button', { name: /steal/i })).toBeNull();
    cleanup();
    visit(0, dress(makeHero('fighter', 5), 'serpent-fang-ring'), 0);
    fireEvent.click(screen.getAllByRole('button', { name: /steal/i })[0]);
    expect(screen.queryByRole('button', { name: /steal/i })).toBeNull();
    expect(screen.getAllByRole('button', { name: /sold/i })).toHaveLength(1);
  });

  it('sells potions', () => {
    visit(0);
    const before = hero().inventory.length;
    fireEvent.click(within(shelf(/^potions$/i)).getAllByRole('button', { name: /buy for/i })[0]);
    expect(hero().inventory).toHaveLength(before + 1);
  });

  it('has other things in another shop', () => {
    const first = visit(0);
    const text = first.container.textContent;
    first.unmount();
    expect(visit(1).container.textContent).not.toBe(text);
  });
});
