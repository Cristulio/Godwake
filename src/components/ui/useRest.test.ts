import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useRest } from './useRest';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const open = () => renderHook(() => useRest<string>({ rest: 200, linger: 400 })).result;
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

it('ignores what the pointer only crosses', () => {
  const hand = open();
  for (const id of ['a', 'b', 'c']) {
    act(() => hand.current.point(id));
    pass(120);
    expect(hand.current.settled).toBeNull();
  }
  pass(80);
  expect(hand.current.settled).toBe('c');
});

it('goes from one thing to the next without letting go in between', () => {
  const hand = open();
  act(() => hand.current.point('a'));
  pass(200);
  act(() => hand.current.leave('a'));
  pass(150);
  expect(hand.current.settled).toBe('a');
  act(() => hand.current.point('b'));
  pass(199);
  expect(hand.current.settled).toBe('a');
  pass(1);
  expect(hand.current.settled).toBe('b');
});

it('lets go a little after the pointer has left', () => {
  const hand = open();
  act(() => hand.current.point('a'));
  pass(200);
  act(() => hand.current.leave('a'));
  pass(399);
  expect(hand.current.settled).toBe('a');
  pass(1);
  expect(hand.current.settled).toBeNull();
});

it('a late goodbye doesn’t cancel where the pointer is now', () => {
  const hand = open();
  act(() => hand.current.point('b'));
  act(() => hand.current.leave('a'));
  expect(hand.current.at).toBe('b');
});

it('the keyboard doesn’t wait', () => {
  const hand = open();
  act(() => hand.current.point('a', true));
  expect(hand.current.settled).toBe('a');
});
