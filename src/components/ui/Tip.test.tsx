import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Tip } from './Tip';
import { TipDock } from './tipDock';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const note = () => screen.queryByRole('tooltip');
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

function touch(target: Element, ms: number) {
  fireEvent.pointerDown(target, { pointerType: 'touch' });
  pass(ms);
  fireEvent.pointerUp(target, { pointerType: 'touch' });
  fireEvent.click(target);
}

describe('a note', () => {
  it('waits a moment, and not at all when only passing by', () => {
    render(<Tip content="Gold">240</Tip>);
    const chip = screen.getByText('240');
    fireEvent.pointerEnter(chip, { pointerType: 'mouse' });
    pass(200);
    fireEvent.pointerLeave(chip, { pointerType: 'mouse' });
    pass(1000);
    expect(note()).toBeNull();
    fireEvent.pointerEnter(chip, { pointerType: 'mouse' });
    pass(400);
    expect(note()).toHaveTextContent('Gold');
    fireEvent.pointerLeave(chip, { pointerType: 'mouse' });
    expect(note()).toBeNull();
  });

  it('opens at once in the panel of a fight', () => {
    const panel = document.createElement('div');
    render(<TipDock.Provider value={panel}><Tip content="Gold">240</Tip></TipDock.Provider>);
    fireEvent.pointerEnter(screen.getByText('240'), { pointerType: 'mouse' });
    expect(panel).toHaveTextContent('Gold');
  });

  it('read by holding a button doesn’t press it', () => {
    const buy = vi.fn();
    render(<Tip mode="wrap" content="What you wear now"><button onClick={buy}>Buy</button></Tip>);
    touch(screen.getByText('Buy'), 500);
    expect(note()).toHaveTextContent('What you wear now');
    expect(buy).not.toHaveBeenCalled();
  });

  it('with nothing to say never swallows a slow tap', () => {
    const buy = vi.fn();
    render(<Tip mode="wrap" content={false}><button onClick={buy}>Buy</button></Tip>);
    touch(screen.getByText('Buy'), 500);
    expect(buy).toHaveBeenCalledOnce();
  });
});
