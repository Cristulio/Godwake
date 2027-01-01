import { describe, expect, it } from 'vitest';
import { FINE, placeCast } from './places';
import { lightAt, roomPlan } from './rooms';
import { chapterScene } from '../../assets/scenes';

const FILES = Object.keys(import.meta.glob('../../assets/rooms/*.webp'));
const ROOMS = Array.from({ length: 14 }, (_, i) => i + 1).flatMap((chapter) => (['combat', 'elite', 'boss'] as const).map((kind) => chapterScene(chapter, kind)));
const CROWD = placeCast(Array.from({ length: 6 }, (_, i) => ({ id: `${i}`, name: 'goblin', dead: false })), 767, 590);
const FURTHEST = Math.min(...[...CROWD.foes.values()].map((p) => p.ground));

describe('the rooms', () => {
  it('has one of its own for every chapter and kind of fight', () => {
    expect(new Set(ROOMS).size).toBe(42);
    expect(ROOMS.filter((id) => !roomPlan(id))).toEqual([]);
    expect(ROOMS.flatMap((id) => [`../../assets/rooms/${id}.paint.webp`, `../../assets/rooms/${id}.way.webp`]).filter((f) => !FILES.includes(f))).toEqual([]);
  });

  it('has floor under everybody, the last row of a crowd too', () => {
    expect(ROOMS.filter((id) => roomPlan(id)!.floor > FURTHEST + 2 / FINE)).toEqual([]);
  });

  // The stage draws 14 at most, and a busy fight brings nine of its own.
  it('leaves room for the lights of a fight', () => {
    expect(ROOMS.filter((id) => roomPlan(id)!.lights.length > 5)).toEqual([]);
  });

  it('gets darker with every chapter', () => {
    const light = Array.from({ length: 14 }, (_, i) => lightAt(i + 1));
    expect(light).toEqual([...light].sort((a, b) => b - a));
    expect(new Set(light).size).toBe(14);
  });
});
