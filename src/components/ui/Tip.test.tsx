import { useMemo } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Tip } from './Tip';
import { TipDock } from './tipDock';
import { useRest } from './useRest';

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
    pass(500);
    expect(note()).toHaveTextContent('Gold');
    fireEvent.pointerLeave(chip, { pointerType: 'mouse' });
    expect(note()).toBeNull();
  });

  it('goes to the panel of a fight, once the pointer has settled', () => {
    const panel = document.createElement('div');
    function Fight() {
      const { settled, point, leave } = useRest<string>({ rest: 200, linger: 400 });
      const dock = useMemo(() => ({ panel, shown: settled, point, leave }), [settled, point, leave]);
      return <TipDock.Provider value={dock}><Tip content="Gold">240</Tip><Tip content="Health">9/12</Tip></TipDock.Provider>;
    }
    render(<Fight />);
    const [gold, health] = [screen.getByText('240'), screen.getByText('9/12')];
    fireEvent.pointerEnter(gold, { pointerType: 'mouse' });
    pass(100);
    expect(panel).toBeEmptyDOMElement();
    pass(100);
    expect(panel).toHaveTextContent('Gold');
    fireEvent.pointerLeave(gold, { pointerType: 'mouse' });
    fireEvent.pointerEnter(health, { pointerType: 'mouse' });
    pass(100);
    expect(panel).toHaveTextContent('Gold');
    pass(100);
    expect(panel).toHaveTextContent(/^Health$/);
    fireEvent.pointerLeave(health, { pointerType: 'mouse' });
    pass(400);
    expect(panel).toBeEmptyDOMElement();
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
