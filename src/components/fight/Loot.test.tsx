import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeHero } from '../../test/fight';
import { Loot } from './Loot';

vi.mock('../../engine/audio', async (real) => ({ ...(await real<object>()), playSfx: () => {} }));
beforeEach(() => void vi.useFakeTimers());
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('the chest', () => {
  const tired = () => { const c = makeHero('fighter', 3); return { ...c, actionEconomy: { ...c.actionEconomy, actionUsed: true } }; };
  const show = () => { const onTake = vi.fn(), onLeave = vi.fn(); render(<Loot character={tired()} gold={60} onTake={onTake} onLeave={onLeave} />); return { onTake, onLeave }; };
  const things = () => [...document.querySelectorAll('.loot-thing')].map((b) => b.textContent ?? '');
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it('says nothing about what is inside until it is opened', () => {
    show();
    expect(document.body.textContent).not.toMatch(/Headsman|Tollgate|Widow/);
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(things()).toHaveLength(3);
  });

  it('says what each thing changes, even right after a fight', () => {
    show();
    fireEvent.click(screen.getByText('Open it'));
    const [headsman, tollgate, plate] = things();
    expect(headsman).toMatch(/Damage \d+ to \d+ \d+ to \d+/);
    expect(headsman).toMatch(/Armor 16 14/);
    expect(tollgate).toMatch(/Armor 16 17/);
    expect(tollgate).not.toMatch(/Damage/);
    expect(plate).toMatch(/Armor 16 19/);
  });

  it('gives nothing until everything is out, and then only one, worn at once', () => {
    const { onTake } = show();
    fireEvent.keyDown(window, { key: 'Enter' });
    fireEvent.keyDown(window, { key: '1' });
    wait(300);
    expect(onTake).not.toHaveBeenCalled();
    wait(4000);
    fireEvent.keyDown(window, { key: '2' });
    fireEvent.keyDown(window, { key: '1' });
    wait(2000);
    expect(onTake).toHaveBeenCalledTimes(1);
    expect(onTake.mock.calls[0][1]).toBe('tollgate');
    expect(onTake.mock.calls[0][0].equipped).toMatchObject({ mainHand: { itemId: 'longsword' }, offHand: { itemId: 'tollgate' } });
  });
});
