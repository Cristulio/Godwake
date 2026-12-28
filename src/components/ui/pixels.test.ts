import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanStep, pageBox, pageSize, pageZoom, screenRatio, watchPixelRatio, wholePixel } from './pixels';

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

describe('pageZoom', () => {
  it.each([
    ['the window the game was drawn for', 1584, 861, 1, 1],
    ['a laptop', 1366, 768, 1, 1],
    ['a phone', 390, 844, 3, 1],
    ['a full HD screen', 1920, 1080, 1, 4 / 3],
    ['a 1440p screen', 2560, 1440, 1, 5 / 3],
    ['an ultrawide screen', 3440, 1440, 1, 5 / 3],
    ['a 4K screen', 3840, 2160, 1, 8 / 3],
    ['a 4K screen at 150%', 2560, 1440, 1.5, 16 / 9],
  ])('on %s', (_, width, height, ratio, zoom) => {
    expect(pageZoom(width, height, ratio)).toBeCloseTo(zoom, 6);
  });

  it('keeps every enlarged window in the proportions the game was drawn for', () => {
    for (let height = 700; height <= 2400; height += 10) {
      const zoom = pageZoom(height * 1.78, height, 1);
      if (zoom === 1) continue;
      expect(height / zoom).toBeGreaterThanOrEqual(800);
      expect(height / zoom).toBeLessThanOrEqual(1010);
      expect((height * 1.78) / zoom).toBeGreaterThanOrEqual(1280);
      expect(zoom * 3).toBeCloseTo(Math.round(zoom * 3), 6);
    }
  });
});

it('enlarges the page with the window, and measures it in page units', () => {
  vi.stubGlobal('devicePixelRatio', 1);
  vi.stubGlobal('innerWidth', 3440);
  vi.stubGlobal('innerHeight', 1440);
  const stop = watchPixelRatio();
  const root = document.documentElement;
  expect(Number(root.style.getPropertyValue('--ui'))).toBeCloseTo(5 / 3, 5);
  expect(screenRatio()).toBeCloseTo(5 / 3, 6);
  expect(pageSize().height).toBeCloseTo(864, 3);
  expect(root.dataset.short).toBeUndefined();
  expect(root.style.getPropertyValue('--px3')).toBe('3px');
  const anchor = document.createElement('i');
  anchor.getBoundingClientRect = () => new DOMRect(500, 100, 50, 25);
  expect(pageBox(anchor)).toMatchObject({ left: 300, top: 60, width: 30, height: 15, right: 330, bottom: 75 });

  vi.stubGlobal('innerWidth', 1920);
  vi.stubGlobal('innerHeight', 1080);
  window.dispatchEvent(new Event('resize'));
  expect(root.dataset.short).toBe('');
  stop();
});
