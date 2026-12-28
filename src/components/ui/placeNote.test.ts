import { describe, expect, it } from 'vitest';
import { placeNote, type Box } from './placeNote';

const view = { width: 1280, height: 720 };
const box = (left: number, top: number, width: number, height: number): Box => ({ left, top, right: left + width, bottom: top + height });
const at = (spot: { left: number; top: number }, width: number, height: number) => box(spot.left, spot.top, width, height);
const covers = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

describe('placeNote', () => {
  it('stays next to the thing when there is room', () => {
    const anchor = box(600, 300, 40, 40);
    const note = at(placeNote(anchor, 200, 80, [], view), 200, 80);
    expect(covers(note, anchor)).toBe(false);
    expect(Math.min(Math.abs(note.left - anchor.right), Math.abs(anchor.left - note.right), Math.abs(note.top - anchor.bottom), Math.abs(anchor.top - note.bottom))).toBe(8);
  });

  it('goes past a whole shelf rather than cover a neighbour', () => {
    const cards = [0, 1, 2, 3].flatMap((row) => [0, 1].map((col) => box(700 + col * 285, 90 + row * 150, 270, 140)));
    for (const anchor of cards) {
      const note = at(placeNote(anchor, 288, 240, cards.filter((c) => c !== anchor), view), 288, 240);
      expect(cards.some((c) => covers(note, c))).toBe(false);
    }
  });

  it('never leaves the window', () => {
    for (const anchor of [box(0, 0, 30, 30), box(1250, 690, 30, 30), box(0, 700, 1280, 20)]) {
      const note = at(placeNote(anchor, 320, 200, [], view), 320, 200);
      expect(note.left).toBeGreaterThanOrEqual(8);
      expect(note.top).toBeGreaterThanOrEqual(8);
      expect(note.right).toBeLessThanOrEqual(1272);
      expect(note.bottom).toBeLessThanOrEqual(712);
    }
  });

  it('covers as little as it can when everything is taken', () => {
    const wall = [box(0, 0, 1280, 300), box(0, 420, 1280, 300)];
    const note = at(placeNote(box(600, 320, 60, 60), 300, 90, wall, view), 300, 90);
    expect(covers(note, box(600, 320, 60, 60))).toBe(false);
    expect(wall.some((w) => covers(note, w))).toBe(false);
  });
});
