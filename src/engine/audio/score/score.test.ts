import { describe, expect, it, vi } from 'vitest';
import { MUSIC_IDS } from '../ids';
import { MAX_VOICES } from '../player';
import { SCORES } from './index';
import { Song, type Part } from './song';

/** Every score, compiled once, with the parts it was written in. */
const scores = MUSIC_IDS.map((id) => {
  const compile = vi.spyOn(Song.prototype, 'compile');
  const track = SCORES[id]();
  const song = compile.mock.contexts[0] as Song;
  compile.mockRestore();
  return { id, track, song };
});

const MELODIC = new Set(['cello', 'violin', 'voice', 'flute', 'horn', 'reed', 'glass', 'box']);

/** Longest run of touching notes that climb by step. */
function longestClimb(part: Part): number {
  const notes = [...part.notes].sort((a, b) => a.at - b.at);
  let run = 1;
  let top = 1;
  for (let i = 1; i < notes.length; i++) {
    const step = notes[i].midi - notes[i - 1].midi;
    const touching = notes[i].at - (notes[i - 1].at + notes[i - 1].len) < 0.3;
    run = touching && (step === 1 || step === 2) ? run + 1 : 1;
    top = Math.max(top, run);
  }
  return top;
}

describe('the score', () => {
  it.each(scores)('$id is a full piece that loops cleanly', ({ track }) => {
    expect(track.length).toBeGreaterThan(70);
    expect(track.voices[0].t).toBeLessThan(0.1);
    for (const v of track.voices) {
      expect(v.t).toBeGreaterThanOrEqual(0);
      expect(v.t).toBeLessThan(track.length);
      expect(v.strip).toBeLessThan(track.strips.length);
      expect(Number.isFinite(v.gain * v.len * v.rate)).toBe(true);
    }
    expect(track.cues[0]).toBe(0);
    for (const cue of track.cues) {
      expect(cue).toBeLessThan(track.length);
      expect(track.voices.some((v) => Math.abs(v.t - cue) < 0.12)).toBe(true);
    }
  });

  it.each(scores)('$id has no long silence', ({ track }) => {
    let heard = 0;
    for (const v of track.voices) {
      if (v.layer) continue;
      expect(v.t - heard).toBeLessThan(2);
      heard = Math.max(heard, v.t + v.len);
    }
  });

  it.each(scores)('$id never asks for more voices than the player has', ({ track }) => {
    const edges = track.voices.flatMap((v) => [
      [v.t, 1],
      [v.t + v.len + v.release, -1],
    ]);
    edges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let now = 0;
    let top = 0;
    for (const [, d] of edges) top = Math.max(top, (now += d));
    expect(top).toBeLessThanOrEqual(MAX_VOICES);
  });

  it.each(scores)('$id has no melody that climbs like a stair', ({ song }) => {
    for (const part of song.parts) if (MELODIC.has(part.inst)) expect(longestClimb(part)).toBeLessThan(4);
  });

  it('only boss themes hold layers back', () => {
    for (const { id, track } of scores) {
      const layers = new Set(track.voices.map((v) => v.layer));
      expect([...layers].sort()).toEqual(id.startsWith('boss') ? [0, 1, 2] : [0]);
    }
  });

  it('compiles the same way every time', () => {
    expect(SCORES.hub_theme()).toEqual(scores.find((s) => s.id === 'hub_theme')!.track);
  });
});
