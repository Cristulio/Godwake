import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeHero } from '../../test/fight';
import type { ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { Chest } from './Chest';
import { openerOf } from './openers';

vi.mock('../../engine/audio', async (real) => ({ ...(await real<object>()), playSfx: () => {} }));
beforeEach(() => void vi.useFakeTimers());
afterEach(() => { cleanup(); vi.useRealTimers(); });

/** From before the first chapter, so only the items themselves count. */
const THREE: ItemRef[] = ['headsman', 'tollgate', 'widows-plate'].map((itemId) => ({ itemId }));

describe('the chest', () => {
  const tired = () => { const c = makeHero('fighter', 3); return { ...c, actionEconomy: { ...c.actionEconomy, actionUsed: true } }; };
  const show = (items: readonly ItemRef[] = THREE, character: Character = tired()) => { const onTake = vi.fn(), onLeave = vi.fn(); render(<Chest character={character} items={items} gold={60} onTake={onTake} onLeave={onLeave} />); return { onTake, onLeave }; };
  const things = () => [...document.querySelectorAll('.loot-thing')].map((b) => b.textContent ?? '');
  /** In small steps: each part of the opening sets the clock of the next. */
  const wait = (ms: number) => { for (let t = 0; t < ms; t += 10) act(() => vi.advanceTimersByTime(10)); };

  it('says nothing about what is inside until it is opened', () => {
    show();
    expect(document.body.textContent).not.toMatch(/Headsman|Tollgate|Widow/);
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(things()).toHaveLength(0);
    wait(openerOf('fighter').open);
    expect(things()).toHaveLength(3);
  });

  it('says what each thing changes, even right after a fight', () => {
    show();
    fireEvent.click(screen.getByText('Open it'));
    wait(1200);
    const [headsman, tollgate, plate] = things();
    expect(headsman).toMatch(/Damage \d+ to \d+ \d+ to \d+/);
    expect(headsman).toMatch(/Armor 16 14/);
    expect(tollgate).toMatch(/Armor 16 17/);
    expect(tollgate).not.toMatch(/Damage/);
    expect(plate).toMatch(/Armor 16 19/);
    expect(plate).toMatch(/You lose Leather Armor and get 10 gold/);
  });

  it('gives nothing until everything is out, and then only one', () => {
    const { onTake } = show();
    fireEvent.keyDown(window, { key: 'Enter' });
    wait(100);
    // This one only hurries the chest.
    fireEvent.keyDown(window, { key: '1' });
    wait(1000);
    expect(onTake).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: '2' });
    wait(2000);
    fireEvent.keyDown(window, { key: '1' });
    wait(2000);
    expect(onTake).toHaveBeenCalledTimes(1);
    expect(onTake).toHaveBeenCalledWith(1);
  });

  it.each(['fighter', 'ranger', 'wizard', 'rogue'] as const)('lets the %s choose in less than a second and a half', (id) => {
    show(undefined, makeHero(id, 3));
    fireEvent.keyDown(window, { key: 'Enter' });
    wait(20);
    expect(document.querySelector(`.loot-tool-${openerOf(id).how}`)).toBeTruthy();
    wait(1450);
    expect(document.querySelector('.loot-out')).toBeTruthy();
  });

  it('shows everything at once after a click, and that click takes nothing', () => {
    const { onTake } = show();
    fireEvent.click(document.querySelector('.loot-chest')!);
    wait(50);
    fireEvent.click(document.querySelector('.loot-chest')!);
    expect(document.querySelector('.loot-out')).toBeTruthy();
    expect(things()).toHaveLength(3);
    wait(3000);
    expect(onTake).not.toHaveBeenCalled();
    fireEvent.click(document.querySelectorAll('.loot-thing')[2]);
    // Nor does it wait for the last flourish.
    fireEvent.click(document.querySelector('.loot')!);
    expect(onTake).toHaveBeenCalledTimes(1);
    wait(3000);
    expect(onTake).toHaveBeenCalledTimes(1);
  });

  it('with only gold in it, says how much and goes on', () => {
    const { onLeave } = show([], makeHero('wizard', 3));
    fireEvent.keyDown(window, { key: 'Enter' });
    wait(1500);
    expect(screen.getByText('60 gold')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(onLeave).toHaveBeenCalledTimes(1);
  });
});
