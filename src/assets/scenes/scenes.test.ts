import { describe, expect, it } from 'vitest';
import { chapterScene, hasScene, sceneBook, sceneIds, sceneSize, sceneUrl } from '.';

const CHAPTERS = Array.from({ length: 14 }, (_, i) => i + 1);
const FILES = Object.keys(import.meta.glob('./*.webp')).map((f) => f.slice(2, -5));

describe('the painted scenes', () => {
  it('has one of its own for every event, view and camp of the road', () => {
    for (const kind of ['event', 'vista'] as const) expect(new Set(CHAPTERS.map((c) => chapterScene(c, kind))).size, kind).toBe(14);
    expect(CHAPTERS.slice(0, 13).filter((c) => !hasScene(`camp-${c}`))).toEqual([]);
  });

  it('has a small picture of every room of the fights', () => {
    const rooms = CHAPTERS.flatMap((c) => (['combat', 'elite', 'boss'] as const).map((kind) => chapterScene(c, kind)));
    expect(new Set(rooms).size).toBe(42);
    expect(rooms.filter((id) => !sceneUrl(id))).toEqual([]);
  });

  it('has no picture without a scene, and no scene without a picture', () => {
    expect([...FILES].sort()).toEqual([...sceneIds()].sort());
  });

  it('keeps people, lights and fires inside the picture', () => {
    const lost = sceneIds().filter((id) => {
      const [width, height] = sceneSize(id), { stand, lights = [], flames = [] } = sceneBook(id);
      return [...lights, ...flames, ...(stand ? [stand] : [])].some(([x, y]) => x < 0 || y < 0 || x > width || y > height);
    });
    expect(lost).toEqual([]);
  });

  // The stage draws 14 at most, and each fire takes one.
  it('never has more than five lights', () => {
    expect(sceneIds().filter((id) => (sceneBook(id).lights?.length ?? 0) > 5)).toEqual([]);
  });
});
