import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeHero } from '../../test/fight';
import { TakeOne } from './TakeOne';

vi.mock('./FigureView', () => ({ FigureView: () => null }));
vi.mock('../../engine/audio', async (real) => ({ ...(await real<object>()), playSfx: () => {} }));
afterEach(cleanup);

describe('Take one', () => {
  const tired = () => { const c = makeHero('fighter', 3); return { ...c, actionEconomy: { ...c.actionEconomy, actionUsed: true } }; };

  it('says what each piece changes, even right after a fight', () => {
    render(<TakeOne character={tired()} gold={60} onTake={() => {}} onLeave={() => {}} />);
    const [headsman, tollgate, plate] = screen.getAllByRole('button').map((b) => b.textContent ?? '');
    expect(headsman).toMatch(/Damage\d+ to \d+\d+ to \d+/);
    expect(headsman).toMatch(/Armor1614/);
    expect(tollgate).toMatch(/Armor1617/);
    expect(tollgate).not.toMatch(/Damage/);
    expect(plate).toMatch(/Armor1619/);
  });

  it('is taken with a click or its number, and worn at once', () => {
    const onTake = vi.fn();
    render(<TakeOne character={tired()} gold={60} onTake={onTake} onLeave={() => {}} />);
    fireEvent.keyDown(window, { key: '1' });
    expect(onTake.mock.calls[0][0].equipped).toMatchObject({ mainHand: { itemId: 'headsman' }, offHand: null });
    fireEvent.click(screen.getAllByRole('button')[1]);
    expect(onTake.mock.calls[1][0].equipped).toMatchObject({ mainHand: { itemId: 'longsword' }, offHand: { itemId: 'tollgate' } });
  });
});
