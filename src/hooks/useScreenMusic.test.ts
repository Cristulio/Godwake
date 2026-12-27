import { describe, expect, it } from 'vitest';
import { screenMusic } from './useScreenMusic';

type Game = Parameters<typeof screenMusic>[0];
const at = (screen: Game['screen'], more: { phase?: string; kind?: string; chapter?: number; combat?: boolean; character?: boolean } = {}) =>
  screenMusic({
    screen,
    delve: more.phase ? { phase: more.phase, currentRoomIdx: 0, rooms: [{ id: 'r', kind: more.kind ?? 'rest', chapter: more.chapter ?? 1 }] } : null,
    combat: more.combat ? {} : null,
    character: more.character ? {} : null,
    newGamePlusFlow: false,
  } as unknown as Game);

describe('screenMusic', () => {
  it('leaves screens that choose their own music alone', () => {
    for (const screen of ['title', 'hub', 'druid-grove', 'ending'] as const) expect(at(screen)).toBeNull();
    for (const kind of ['combat', 'boss', 'shop', 'event']) expect(at('delve', { phase: 'in-room', kind })).toBeNull();
    expect(at('delve', { phase: 'in-room', kind: 'elite', combat: true })).toBeNull();
  });

  it('plays the road between fights, a colder one from chapter 7', () => {
    expect(at('delve', { phase: 'between-rooms', kind: 'combat', chapter: 6 })).toBe('map_theme');
    expect(at('delve', { phase: 'in-room', kind: 'rest', chapter: 7 })).toBe('map_theme_deep');
    expect(at('spoils', { phase: 'in-room', kind: 'combat', chapter: 2, combat: true })).toBe('map_theme');
  });

  it('mourns, celebrates and reads', () => {
    expect(at('delve', { phase: 'failed' })).toBe('death_theme');
    expect(at('reincarnation')).toBe('death_theme');
    expect(at('delve', { phase: 'completed' })).toBe('victory_theme');
    expect(at('codex')).toBe('library_theme');
  });

  it('keeps the town playing while its people are looked over', () => {
    expect(at('character-creation', { character: true })).toBe('hub_theme');
    expect(at('character-creation')).toBe('title_theme');
    expect(at('inventory')).toBe('hub_theme');
  });
});
