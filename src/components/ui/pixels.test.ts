import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanStep, watchPixelRatio, wholePixel } from './pixels';

afterEach(() => vi.unstubAllGlobals());

describe('wholePixel', () => {
  it.each([1, 1.25, 1.5, 1.75, 2, 2.25, 3])('always covers whole screen pixels at %sx', (ratio) => {
    for (const nominal of [1, 2, 3, 4]) {
      const device = wholePixel(nominal, ratio) * ratio;
      expect(device).toBeCloseTo(Math.round(device), 6);
      expect(device).toBeGreaterThanOrEqual(1);
    }
  });

  it('changes nothing on an ordinary screen', () => {
    expect([1, 2, 3, 4].map((n) => wholePixel(n, 1))).toEqual([1, 2, 3, 4]);
  });
});

it.each([[1, 1], [1.25, 4], [1.5, 2], [1.75, 4], [2, 1]])('at %sx edges fall every %s CSS pixels', (ratio, step) => {
  expect(cleanStep(ratio)).toBe(step);
});

it('writes the sizes on the page again when the zoom changes', () => {
  vi.stubGlobal('devicePixelRatio', 1);
  const stop = watchPixelRatio();
  const size = () => document.documentElement.style.getPropertyValue('--px2');
  expect(size()).toBe('2px');
  vi.stubGlobal('devicePixelRatio', 1.25);
  window.dispatchEvent(new Event('resize'));
  expect(size()).toBe('2.4px');
  stop();
});
