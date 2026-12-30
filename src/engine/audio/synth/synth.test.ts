import { describe, expect, it } from 'vitest';
import { SFX_IDS, type SfxId } from '../ids';
import { INSTRUMENTS, renderZone, zonePitch, type InstrumentId } from './instruments';
import { renderImpulse } from './reverb';
import { EFFECTS, renderEffect } from './sfx';

const peakOf = (channels: Float32Array[]) => channels.reduce((top, ch) => ch.reduce((m, v) => Math.max(m, Math.abs(v)), top), 0);

describe('instruments', () => {
  it.each(Object.keys(INSTRUMENTS) as InstrumentId[])('%s makes a clean sample', (id) => {
    const pitch = zonePitch(id, 60);
    const { channels, sampleRate, loop } = renderZone(`${id}:${pitch}:0`);
    const top = peakOf(channels);
    expect(top).toBeGreaterThan(0.02);
    expect(top).toBeLessThan(2);
    for (const ch of channels) {
      if (!loop) {
        expect(Math.abs(ch[0])).toBeLessThan(0.02);
        expect(Math.abs(ch[ch.length - 1])).toBeLessThan(0.001);
        continue;
      }
      // The step over the seam is no larger than the steps the wave takes anyway.
      const from = Math.round(loop[0] * sampleRate);
      let step = 0;
      for (let i = from + 1; i < ch.length; i++) step = Math.max(step, Math.abs(ch[i] - ch[i - 1]));
      expect(Math.abs(ch[from] - ch[ch.length - 1])).toBeLessThanOrEqual(step);
    }
  });

  it.each(['harp:36:0', 'guitar:41:0', 'pizz:37:0'] as const)('%s has no tick where the string comes round', (key) => {
    const { channels: [ch], sampleRate } = renderZone(key);
    const from = Math.floor(0.02 * sampleRate);
    const bends = Array.from({ length: 1000 }, (_, i) => Math.abs(ch[from + i + 1] - 2 * ch[from + i] + ch[from + i - 1]));
    expect(Math.max(...bends)).toBeLessThan((bends.reduce((a, b) => a + b, 0) / bends.length) * 8);
  });

  it('gives the same sample for the same name', () => {
    expect(renderZone('box:76:0')).toEqual(renderZone('box:76:0'));
  });
});

describe('rooms', () => {
  it('die away to nothing', () => {
    for (const ch of renderImpulse('nave', 22050)) {
      expect(peakOf([ch])).toBeGreaterThan(0);
      expect(peakOf([ch.subarray(ch.length - 200)])).toBeLessThan(1e-4);
    }
  });
});

describe('effects', () => {
  it.each(SFX_IDS)('%s is audible, never clips and ends in silence', (id) => {
    const { channels } = renderEffect(id, 0);
    const top = peakOf(channels);
    expect(20 * Math.log10(top)).toBeCloseTo(EFFECTS[id].peak, 1);
    expect(EFFECTS[id].peak).toBeLessThanOrEqual(-3);
    for (const ch of channels) expect(Math.abs(ch[ch.length - 1])).toBeLessThan(1e-3);
  });

  it('has several takes of everything that repeats in a fight', () => {
    for (const id of SFX_IDS) if (/^(hit|swing|dice|miss|block|player_hurt|monster_death)/.test(id)) expect(EFFECTS[id].takes).toBeGreaterThanOrEqual(3);
    expect(renderEffect('hit_blade', 0)).not.toEqual(renderEffect('hit_blade', 1));
  });
});

describe('length', () => {
  /** Seconds until it stays 30 dB under its loudest moment. */
  const heard = (id: SfxId) => {
    const { channels: [l, r], sampleRate } = renderEffect(id, 0), step = Math.floor(sampleRate * 0.02), level: number[] = [];
    for (let i = 0; i + step <= l.length; i += step) {
      let sum = 0;
      for (let k = i; k < i + step; k++) sum += l[k] ** 2 + r[k] ** 2;
      level.push(Math.sqrt(sum));
    }
    return (level.findLastIndex((v) => v > Math.max(...level) * 0.0316) + 1) * 0.02;
  };
  const TUNES = ['level_up_sting', 'victory_sting', 'death_sting', 'reincarnation_sting', 'boss_intro', 'boss_phase'];

  it('what sounds many times in a run is over in less than three quarters of a second, and a tune in two and a half', () => {
    const long = SFX_IDS.map((id) => [id, heard(id)] as const).filter(([id, s]) => s > (TUNES.includes(id) ? 2.6 : 0.75));
    expect(long).toEqual([]);
  });
});
