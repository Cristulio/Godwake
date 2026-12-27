import { beforeEach, describe, expect, it, vi } from 'vitest';
import { audioEngine } from './AudioEngine';
import { BOSS_MUSIC, COMBAT_MUSIC, MUSIC_IDS } from './ids';
import { pickCombatMusic, playSfx } from './index';

describe('the music of a fight', () => {
  it('changes colour as the soul goes deeper', () => {
    for (const [chapter, pool] of [[1, COMBAT_MUSIC.early], [4, COMBAT_MUSIC.early], [5, COMBAT_MUSIC.middle], [8, COMBAT_MUSIC.middle], [9, COMBAT_MUSIC.late], [12, COMBAT_MUSIC.late]] as const) {
      const heard = new Set(Array.from({ length: 40 }, (_, i) => pickCombatMusic(`foe-${i}`, { chapter })));
      expect([...heard].sort()).toEqual([...pool].sort());
    }
  });

  it('never repeats the last fight', () => {
    let prev: string | null = null;
    for (let i = 0; i < 200; i++) {
      const id = pickCombatMusic(`foe-${i % 9}`, { chapter: (i % 12) + 1, boss: i % 5 === 0 });
      expect(id).not.toBe(prev);
      expect(MUSIC_IDS).toContain(id);
      prev = id;
    }
  });

  it('gives bosses, elites and the Throne act their own', () => {
    expect(BOSS_MUSIC).toContain(pickCombatMusic('archlich', { chapter: 6, boss: true }));
    expect(pickCombatMusic('hunter', { chapter: 6, elite: true })).toBe('combat_elite');
    expect(pickCombatMusic('courtier', { chapter: 13 })).toBe('combat_throne');
    expect(pickCombatMusic('slain-god', { chapter: 14, boss: true })).toBe('boss_throne');
  });
});

describe('a blow that lands', () => {
  const heard = vi.spyOn(audioEngine, 'playSfx').mockImplementation(() => {});
  beforeEach(() => {
    vi.useFakeTimers({ now: Date.now() + 60_000 });
    heard.mockClear();
  });

  it('sounds like the weapon that was swung', () => {
    for (const [swing, hit] of [['swing_whoosh_blade', 'hit_blade'], ['swing_whoosh_bow', 'hit_pierce'], ['swing_whoosh_blunt', 'hit_blunt'], ['swing_claw_tear', 'hit_claw']] as const) {
      playSfx(swing);
      vi.advanceTimersByTime(460);
      playSfx('hit_thud');
      expect(heard).toHaveBeenLastCalledWith(hit);
    }
  });

  it('is a plain thud without a swing just before it', () => {
    playSfx('swing_whoosh_blade');
    vi.advanceTimersByTime(5000);
    playSfx('hit_thud');
    expect(heard).toHaveBeenLastCalledWith('hit_thud');
  });
});
