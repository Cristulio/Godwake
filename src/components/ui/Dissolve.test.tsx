import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Dissolve } from './Dissolve';

const layers = (root: HTMLElement) => [...root.querySelectorAll('.dissolve-layer')].map((e) => e.textContent);
const finish = () => act(() => vi.advanceTimersByTime(900));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('keeps the old picture until the new one covers it', () => {
  const { container, rerender } = render(<Dissolve id="a">cells</Dissolve>);
  rerender(<Dissolve id="b">shrine</Dissolve>);
  expect(layers(container)).toEqual(['cells', 'shrine']);
  finish();
  expect(layers(container)).toEqual(['shrine']);
});

it('follows a change of mind and never piles up', () => {
  const { container, rerender } = render(<Dissolve id="a">cells</Dissolve>);
  rerender(<Dissolve id="b">shrine</Dissolve>);
  rerender(<Dissolve id="a">cells</Dissolve>);
  expect(layers(container)).toEqual(['cells', 'shrine', 'cells']);
  finish();
  expect(layers(container)).toEqual(['cells']);
});

it('updates what is on top without melting', () => {
  const { container, rerender } = render(<Dissolve id="a">12 gold</Dissolve>);
  rerender(<Dissolve id="a">13 gold</Dissolve>);
  expect(layers(container)).toEqual(['13 gold']);
});
