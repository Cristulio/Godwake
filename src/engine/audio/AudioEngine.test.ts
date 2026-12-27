import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioEngine } from './AudioEngine';
import type { Bank } from './bank';
import { sources, FakeAudioContext } from './fakeAudio';
import type { MusicId } from './ids';
import { SCORES } from './score';

const zone = () => ({ channels: [new Float32Array(64)], sampleRate: 8000 });

/** Answers a moment later, like the worker, with real scores and blank samples. */
const bank = {
  ask(order: readonly unknown[], _need: string, done: (made: unknown) => void) {
    setTimeout(() => done(order[0] === 'score' ? SCORES[order[1] as MusicId]() : order[0] === 'fx' ? [zone(), zone(), zone()] : [zone()]), 5);
  },
  drop() {},
} as unknown as Bank;

/** Let the context's clock and the page's timers run together. */
function pass(seconds: number) {
  for (let t = 0; t < seconds; t += 0.05) {
    vi.advanceTimersByTime(50);
    FakeAudioContext.live!.run(0.05);
  }
}

const started = (from: number) => sources.filter((s) => s.startedAt >= from);

describe('AudioEngine', () => {
  let engine: AudioEngine;

  beforeEach(() => {
    vi.useFakeTimers();
    sources.length = 0;
    vi.stubGlobal('AudioContext', FakeAudioContext);
    engine = new AudioEngine(bank);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('starts a track and keeps notes scheduled ahead', () => {
    engine.playMusic('hub_theme');
    expect(engine.currentMusic()).toBe('hub_theme');
    pass(12);
    const now = FakeAudioContext.live!.currentTime;
    expect(started(0).length).toBeGreaterThan(10);
    expect(started(now + 0.5).length).toBeGreaterThan(0);
  });

  it('plays on when one screen stops a track and the next asks for it again', () => {
    engine.playMusic('hub_theme');
    pass(12);
    engine.stopMusic();
    engine.playMusic('hub_theme');
    pass(3);
    expect(engine.currentMusic()).toBe('hub_theme');
    expect(sources.some((s) => s.cut)).toBe(false);
  });

  it('falls silent when nobody asks again, and comes back at the next section', () => {
    engine.playMusic('hub_theme');
    pass(14);
    engine.stopMusic();
    expect(engine.currentMusic()).toBeNull();
    pass(3);
    const quiet = FakeAudioContext.live!.currentTime;
    expect(started(quiet).length).toBe(0);

    engine.playMusic('hub_theme');
    pass(12);
    const track = SCORES.hub_theme();
    const second = track.voices.filter((v) => v.t >= track.cues[1] - 0.03);
    const again = started(quiet);
    expect(again[1].startedAt - again[0].startedAt).toBeCloseTo(second[1].t - second[0].t, 3);
  });

  it('only keeps the last track asked for', () => {
    engine.playMusic('hub_theme');
    engine.playMusic('boss_theme');
    engine.playMusic('shop_theme');
    pass(10);
    expect(engine.currentMusic()).toBe('shop_theme');
    const shop = SCORES.shop_theme().voices.filter((v) => v.t < 5).length;
    expect(started(0).filter((s) => s.startedAt < 5).length).toBeLessThanOrEqual(shop);
  });

  it('brings in the layers of a boss theme one by one', () => {
    engine.playMusic('boss_theme');
    pass(3);
    expect(started(0).length).toBeGreaterThan(0);
    const base = SCORES.boss_theme().voices.filter((v) => v.layer === 0).length;
    engine.bumpMusicIntensity();
    engine.bumpMusicIntensity();
    engine.bumpMusicIntensity();
    const { length } = SCORES.boss_theme();
    pass(length);
    expect(started(0).length).toBeGreaterThan(base * 1.3);
  });

  it('plays the takes of an effect in turn and ignores an echo of the same call', () => {
    engine.playSfx('hit_thud');
    pass(3);
    sources.length = 0;
    for (let i = 0; i < 3; i++) {
      engine.playSfx('hit_thud');
      engine.playSfx('hit_thud');
      pass(0.2);
    }
    expect(sources.length).toBe(3);
    expect(new Set(sources.map((s) => s.buffer)).size).toBe(3);
  });

  it('drops effects while the browser holds the context, instead of piling them up', () => {
    engine.playSfx('ui_click');
    pass(3);
    sources.length = 0;
    FakeAudioContext.live!.state = 'suspended';
    engine.playSfx('ui_click');
    engine.playSfx('hit_thud');
    expect(sources.length).toBe(0);
  });

  it('is silent and harmless without Web Audio', () => {
    vi.stubGlobal('AudioContext', undefined);
    expect(() => {
      engine.playMusic('hub_theme');
      engine.playSfx('ui_click');
      engine.stopMusic();
    }).not.toThrow();
  });
});
