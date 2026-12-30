/**
 * Sound effects. Each is built from layers (a transient, a body, a tail) into a
 * short stereo buffer, in several takes with loose numbers, so the hundredth
 * sword stroke isn't the first one again. Musical cues borrow the orchestra.
 */
import type { SfxId } from '../ids';
import { Biquad, addMode, cents, db, fadeEdges, hashSeed, hz, makeRng, spread, type Rng } from './dsp';
import { INSTRUMENTS, renderZone, zonePitch, type InstrumentId, type Zone } from './instruments';

const SR = 32000;

type Kind = 'lp' | 'hp' | 'bp';

/** A sheet of tape. Layers are laid on it at a time, a level and a place. `pace` squeezes every time on it, but no pitch: 0.5 is twice as fast. */
class Tape {
  readonly left: Float32Array;
  readonly right: Float32Array;
  readonly rng: Rng;
  readonly pace: number;

  constructor(seconds: number, rng: Rng, pace = 1) {
    this.pace = pace;
    this.left = new Float32Array(Math.floor(seconds * pace * SR));
    this.right = new Float32Array(this.left.length);
    this.rng = rng;
  }

  /** A loose number around x. */
  near(x: number, by = 0.06): number {
    return x * (1 + spread(this.rng) * by);
  }

  lay(src: Float32Array, at: number, gain: number, pan = 0): this {
    const from = Math.floor(at * this.pace * SR);
    const l = gain * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
    const r = gain * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
    const n = Math.min(src.length, this.left.length - from);
    for (let i = 0; i < n; i++) {
      this.left[from + i] += src[i] * l;
      this.right[from + i] += src[i] * r;
    }
    return this;
  }

  /** Filtered noise whose colour travels through `path` while it swells and dies. */
  air(at: number, len: number, kind: Kind, path: number[], o: { q?: number; rise?: number; gain: number; pan?: number; curve?: number }): this {
    len *= this.pace;
    const n = Math.floor(len * SR);
    const out = new Float32Array(n);
    const f = new Biquad(kind, SR, path[0], o.q ?? 1);
    const rise = Math.max(0.0008, (o.rise ?? 0.002) * this.pace);
    for (let i = 0; i < n; i++) {
      if (i % 32 === 0) {
        const x = (i / n) * (path.length - 1);
        const k = Math.min(path.length - 2, Math.floor(x));
        if (path.length > 1) f.set(kind, SR, path[k] * (path[k + 1] / path[k]) ** (x - k), o.q ?? 1);
      }
      const t = i / SR;
      const env = t < rise ? (t / rise) ** 1.5 : (1 - (t - rise) / (len - rise)) ** (o.curve ?? 2.5);
      out[i] = f.run(this.rng() * 2 - 1) * env * 1.8;
    }
    return this.lay(out, at, o.gain, o.pan);
  }

  /** A tone that slides from one pitch to another. `grit` adds harmonics. */
  tone(at: number, len: number, from: number, to: number, o: { gain: number; rise?: number; slide?: number; grit?: number; pan?: number; shake?: number; curve?: number }): this {
    len *= this.pace;
    const n = Math.floor(len * SR);
    const out = new Float32Array(n);
    const rise = Math.max(0.001, (o.rise ?? 0.002) * this.pace);
    let phase = this.rng() * 0.5;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const f = to + (from - to) * Math.exp(-t / ((o.slide ?? 0.03) * this.pace));
      phase += (2 * Math.PI * f) / SR;
      const env = t < rise ? t / rise : (1 - (t - rise) / (len - rise)) ** (o.curve ?? 3);
      const shake = o.shake ? 0.55 + 0.45 * Math.sin(2 * Math.PI * o.shake * t) : 1;
      let y = Math.sin(phase);
      if (o.grit) y = Math.tanh(y * (1 + o.grit * 4)) * 0.8 + Math.sin(phase * 2.01) * o.grit * 0.3;
      out[i] = y * env * shake;
    }
    return this.lay(out, at, o.gain, o.pan);
  }

  /** Struck metal, wood, bone or glass: [Hz, level, seconds to fall 60 dB]. */
  ring(at: number, modes: Array<[number, number, number]>, o: { gain: number; pan?: number; loose?: number }): this {
    const out = new Float32Array(Math.floor(Math.max(...modes.map((m) => m[2])) * this.pace * SR * 1.1));
    for (const [f, a, long] of modes) {
      const t = long * this.pace;
      addMode(out, SR, this.near(f, o.loose ?? 0.015), this.near(a, 0.15), t * 0.5, t, 0.5, this.rng() * 1.2);
    }
    fadeEdges(out, SR, 0.0006, 0.01);
    return this.lay(out, at, o.gain, o.pan);
  }

  /** Many tiny events: sparks, shards, bubbles, gravel. */
  grains(at: number, len: number, count: number, make: (t: number, x: number) => void): this {
    for (let i = 0; i < count; i++) {
      const x = this.rng() ** 1.4;
      make(at + x * len, x);
    }
    return this;
  }

  /** A note from the orchestra. */
  play(id: InstrumentId, midi: number, at: number, len: number, gain: number, o: { rise?: number; fall?: number; pan?: number; cutoff?: number } = {}): this {
    const pitch = zonePitch(id, midi);
    const z = zone(`${id}:${pitch}:0`);
    const rate = (INSTRUMENTS[id].step ? 2 ** ((midi - pitch) / 12) : 1) * cents(spread(this.rng) * 3) * (z.sampleRate / SR);
    len *= this.pace;
    const rise = (o.rise ?? Math.max(0.002, INSTRUMENTS[id].attack)) * this.pace;
    const fall = (o.fall ?? Math.max(0.12, INSTRUMENTS[id].release)) * this.pace;
    const n = Math.floor((len + fall) * SR);
    const loopFrom = z.loop ? Math.round(z.loop[0] * z.sampleRate) : 0;
    z.channels.forEach((ch, c) => {
      const out = new Float32Array(n);
      const lp = o.cutoff ? new Biquad('lp', SR, o.cutoff, 0.6) : undefined;
      let p = 0;
      for (let i = 0; i < n; i++) {
        if (p >= ch.length - 1) {
          if (!z.loop) break;
          p -= ch.length - loopFrom;
        }
        const j = Math.floor(p);
        const next = j + 1 < ch.length ? ch[j + 1] : ch[loopFrom];
        const t = i / SR;
        const env = Math.min(1, t / rise) * (t > len ? Math.max(0, 1 - (t - len) / fall) ** 2 : 1);
        const y = (ch[j] + (next - ch[j]) * (p - j)) * env;
        out[i] = lp ? lp.run(y) : y;
        p += rate;
      }
      this.lay(out, at, gain * (z.channels.length === 2 ? 0.7 : 1) * 4, z.channels.length === 2 ? (c ? 0.8 : -0.8) : (o.pan ?? 0));
    });
    return this;
  }

  /** The walls answer: a small feedback network, different on each side. */
  room(wet: number, t60: number, dull = 3200): this {
    for (const [ch, delays] of [[this.left, [1116, 1277, 1422, 1557]], [this.right, [1139, 1300, 1445, 1580]]] as const) {
      const lines = delays.map((d) => ({ buf: new Float32Array(Math.floor((d * SR) / 44100)), i: 0, lp: 0, loss: 0.001 ** (d / 44100 / (t60 * this.pace)) }));
      const passes = [341, 113].map((d) => ({ buf: new Float32Array(Math.floor((d * SR) / 44100)), i: 0 }));
      const hp = new Biquad('hp', SR, 180);
      const damp = Math.exp((-2 * Math.PI * dull) / SR);
      for (let n = 0; n < ch.length; n++) {
        const x = hp.run(ch[n]) * 0.25;
        let y = 0;
        for (const l of lines) {
          const out = l.buf[l.i];
          l.lp = out * (1 - damp) + l.lp * damp;
          l.buf[l.i] = x + l.lp * l.loss;
          l.i = l.i + 1 === l.buf.length ? 0 : l.i + 1;
          y += out;
        }
        for (const p of passes) {
          const out = p.buf[p.i];
          p.buf[p.i] = y + out * 0.5;
          y = out - y * 0.5;
          p.i = p.i + 1 === p.buf.length ? 0 : p.i + 1;
        }
        ch[n] += y * wet;
      }
    }
    return this;
  }
}

const zones = new Map<string, Zone>();
function zone(key: Parameters<typeof renderZone>[0]): Zone {
  let z = zones.get(key);
  if (!z) zones.set(key, (z = renderZone(key)));
  return z;
}

interface Effect {
  /** Peak level in dBFS once finished. */
  peak: number;
  seconds: number;
  takes: number;
  make: (t: Tape) => void;
}

/** The weight under every blow. Gritty, so that small speakers, which can't play the note itself, still play its harmonics. */
const thump = (t: Tape, at: number, f: number, len: number, gain: number) => t.tone(at, len, t.near(f * 1.9), t.near(f), { gain: gain * 0.6, slide: 0.022, rise: 0.0015, grit: 0.55 });

const STEEL: Array<[number, number, number]> = [[1240, 0.5, 0.35], [2310, 0.7, 0.3], [3480, 0.45, 0.22], [4720, 0.25, 0.16]];
const PLATE: Array<[number, number, number]> = [[418, 0.7, 0.5], [927, 1, 0.55], [1483, 0.7, 0.42], [2160, 0.5, 0.32], [3090, 0.3, 0.2]];
const WOOD: Array<[number, number, number]> = [[310, 0.8, 0.07], [720, 1, 0.06], [1340, 0.6, 0.045], [2150, 0.25, 0.03]];

const knock = (t: Tape, at: number, gain: number, pan: number) => {
  t.ring(at, [[t.near(820, 0.12), 1, 0.045], [t.near(1530, 0.1), 0.7, 0.035], [t.near(2700, 0.1), 0.3, 0.02], [230, 0.5, 0.05]], { gain, pan });
  t.air(at, 0.008, 'bp', [2600], { gain: gain * 0.35, q: 0.8, pan });
};

const coinDrop = (t: Tape, at: number, gain: number, pan: number) => {
  const f = t.near(2350, 0.14);
  t.ring(at, [[f, 1, 0.28], [f * 1.52, 0.7, 0.22], [f * 2.27, 0.35, 0.13], [f * 0.52, 0.12, 0.05]], { gain, pan });
};

const whoosh = (t: Tape, at: number, len: number, low: number, high: number, gain: number, q = 1.3) =>
  t.air(at, len, 'bp', [low, high, low * 0.8], { gain, q, rise: len * 0.42, curve: 1.8, pan: spread(t.rng) * 0.25 });

export const EFFECTS: Record<SfxId, Effect> = {
  ui_click: { peak: -23, seconds: 0.12, takes: 3, make: (t) => {
    t.ring(0, [[540, 1, 0.045], [1180, 0.4, 0.03], [240, 0.4, 0.05]], { gain: 1, loose: 0.03 });
    t.air(0, 0.006, 'bp', [1500], { gain: 0.25, q: 0.7 });
  } },
  ui_hover: { peak: -35, seconds: 0.06, takes: 3, make: (t) => {
    t.ring(0, [[760, 1, 0.025], [1500, 0.25, 0.015]], { gain: 1, loose: 0.03 });
  } },

  /** A die thrown on a table: it rattles, slower and slower, for as long as it tumbles on screen. */
  dice_clack: { peak: -13, seconds: 0.75, takes: 4, make: (t) => {
    let at = 0.004;
    let gap = t.near(0.052, 0.15);
    for (let i = 0; i < 7; i++) {
      knock(t, at, t.near(1 - i * 0.09, 0.2), spread(t.rng) * 0.3);
      at += gap;
      gap *= t.near(1.18, 0.08);
    }
    t.room(0.25, 0.35);
  } },
  dice_settle: { peak: -12, seconds: 0.35, takes: 3, make: (t) => {
    knock(t, 0, 1, 0.05);
    knock(t, t.near(0.06), 0.45, -0.05);
    t.tone(0, 0.09, 180, 120, { gain: 0.5 });
    t.room(0.25, 0.4);
  } },

  swing_whoosh: { peak: -17, seconds: 0.36, takes: 4, make: (t) => {
    whoosh(t, 0, t.near(0.26), 380, t.near(1300), 1);
    whoosh(t, 0.02, 0.2, 900, 2400, 0.25, 1);
  } },
  swing_whoosh_blade: { peak: -16, seconds: 0.45, takes: 4, make: (t) => {
    whoosh(t, 0, t.near(0.22), 600, t.near(2300), 1, 1.5);
    whoosh(t, 0.015, 0.2, 280, 800, 0.4);
    t.ring(0.05, STEEL, { gain: 0.05, loose: 0.03 });
    t.room(0.12, 0.4);
  } },
  swing_whoosh_blunt: { peak: -15, seconds: 0.45, takes: 4, make: (t) => {
    whoosh(t, 0, t.near(0.34), 150, t.near(560), 1, 1.1);
    whoosh(t, 0.05, 0.24, 500, 1200, 0.22);
    t.tone(0.04, 0.25, 70, 95, { gain: 0.25, rise: 0.1 });
  } },
  swing_whoosh_bow: { peak: -13, seconds: 0.5, takes: 4, make: (t) => {
    t.tone(0, 0.16, t.near(210), t.near(132), { gain: 0.8, grit: 0.35, shake: 34 });
    t.ring(0, WOOD, { gain: 0.35 });
    t.air(0.012, t.near(0.24), 'bp', [2600, 1900, 1100], { gain: 0.6, q: 1.2, rise: 0.02 });
    t.room(0.15, 0.4);
  } },
  swing_whoosh_dagger: { peak: -18, seconds: 0.28, takes: 4, make: (t) => {
    whoosh(t, 0, t.near(0.12), 1100, t.near(3400), 1, 1.6);
    whoosh(t, 0.01, 0.12, 500, 1300, 0.35);
    t.ring(0.03, STEEL.map(([f, a, l]) => [f * 1.5, a, l * 0.5]), { gain: 0.035 });
  } },
  swing_claw_tear: { peak: -13, seconds: 0.4, takes: 4, make: (t) => {
    for (let i = 0; i < 3; i++) t.air(i * 0.028, t.near(0.13), 'bp', [900, t.near(2300), 700], { gain: 0.8 - i * 0.15, q: 1.1, rise: 0.03, pan: (i - 1) * 0.35 });
    t.grains(0.02, 0.13, 16, (at, x) => t.air(at, 0.012, 'bp', [t.near(1700, 0.3)], { gain: 0.6 * (1 - x), q: 2, pan: spread(t.rng) * 0.4 }));
    thump(t, 0.05, 88, 0.12, 0.35);
    t.room(0.12, 0.4);
  } },
  swing_claw_tear_heavy: { peak: -10, seconds: 0.6, takes: 4, make: (t) => {
    for (let i = 0; i < 4; i++) t.air(i * 0.034, t.near(0.2), 'bp', [500, t.near(1500), 420], { gain: 0.9 - i * 0.12, q: 0.9, rise: 0.04, pan: (i - 1.5) * 0.35 });
    t.grains(0.03, 0.2, 26, (at, x) => t.air(at, 0.018, 'bp', [t.near(1100, 0.35)], { gain: 0.7 * (1 - x), q: 1.8, pan: spread(t.rng) * 0.5 }));
    thump(t, 0.06, 58, 0.26, 0.8);
    t.room(0.16, 0.6);
  } },

  hit_thud: { peak: -5, seconds: 0.45, takes: 4, make: (t) => {
    thump(t, 0, 112, 0.16, 0.6);
    t.air(0, 0.09, 'bp', [t.near(640), 380], { gain: 2.4, q: 0.7 });
    t.air(0, 0.01, 'bp', [2200], { gain: 0.7, q: 0.7 });
    t.room(0.14, 0.4);
  } },
  hit_blade: { peak: -5, seconds: 0.55, takes: 4, make: (t) => {
    t.air(0, 0.022, 'bp', [t.near(3300), 2100], { gain: 1.1, q: 0.8 });
    t.air(0.006, t.near(0.1), 'bp', [t.near(1300), 520], { gain: 1.7, q: 0.9, rise: 0.008 });
    thump(t, 0.004, 104, 0.15, 0.8);
    t.ring(0.002, STEEL, { gain: 0.09, loose: 0.03 });
    t.grains(0.02, 0.09, 7, (at, x) => t.air(at, 0.014, 'bp', [t.near(850, 0.3)], { gain: 0.8 * (1 - x), q: 2 }));
    t.room(0.15, 0.5);
  } },
  hit_pierce: { peak: -5, seconds: 0.45, takes: 4, make: (t) => {
    t.air(0, 0.008, 'bp', [t.near(3600)], { gain: 1.1, q: 0.9 });
    t.ring(0, WOOD, { gain: 0.6, loose: 0.06 });
    t.air(0.004, 0.045, 'bp', [t.near(950), 600], { gain: 1.7, q: 1.2 });
    thump(t, 0.003, 132, 0.1, 0.7);
    t.room(0.14, 0.4);
  } },
  hit_blunt: { peak: -4, seconds: 0.65, takes: 4, make: (t) => {
    thump(t, 0, 80, 0.24, 0.62);
    thump(t, 0.002, 188, 0.13, 0.8);
    t.air(0, 0.08, 'bp', [t.near(900), 420], { gain: 2.8, q: 0.6 });
    t.grains(0.008, 0.07, 6, (at, x) => t.ring(at, [[t.near(1500, 0.25), 1, 0.02], [t.near(2400, 0.2), 0.5, 0.014]], { gain: 0.5 * (1 - x) }));
    t.room(0.18, 0.55);
  } },
  hit_claw: { peak: -5.5, seconds: 0.55, takes: 4, make: (t) => {
    for (let i = 0; i < 3; i++) t.air(i * 0.022, t.near(0.07), 'bp', [t.near(1900), 700], { gain: 1.2 - i * 0.2, q: 1, rise: 0.004, pan: (i - 1) * 0.3 });
    t.grains(0.01, 0.13, 14, (at, x) => t.air(at, 0.016, 'bp', [t.near(1000, 0.3)], { gain: 0.9 * (1 - x), q: 1.8, pan: spread(t.rng) * 0.4 }));
    thump(t, 0.004, 92, 0.18, 0.9);
    t.room(0.15, 0.5);
  } },
  crit_hit: { peak: -4, seconds: 1.5, takes: 3, make: (t) => {
    t.air(0, 0.03, 'bp', [t.near(3400), 1800], { gain: 1.4, q: 0.7 });
    t.air(0.004, 0.16, 'bp', [t.near(1400), 420], { gain: 2.2, q: 0.8, rise: 0.006 });
    thump(t, 0, 62, 0.5, 1);
    thump(t, 0.003, 138, 0.2, 0.9);
    t.ring(0.004, PLATE.map(([f, a, l]) => [f * 1.35, a, l * 1.6]), { gain: 0.24, loose: 0.02 });
    t.grains(0.03, 0.22, 12, (at, x) => t.ring(at, [[t.near(1700, 0.3), 1, 0.03]], { gain: 0.3 * (1 - x), pan: spread(t.rng) * 0.6 }));
    t.room(0.4, 1.3);
  } },
  miss_whiff: { peak: -13, seconds: 0.36, takes: 4, make: (t) => {
    whoosh(t, 0, t.near(0.26), 420, t.near(1050), 1, 1);
    t.air(0.03, 0.16, 'bp', [2200, 1500], { gain: 0.15, q: 1, rise: 0.05 });
  } },
  block: { peak: -7, seconds: 0.55, takes: 4, make: (t) => {
    t.ring(0, WOOD, { gain: 1, loose: 0.05 });
    t.ring(0.001, PLATE.map(([f, a, l]) => [f * 1.15, a, l * 0.45]), { gain: 0.3, loose: 0.04 });
    thump(t, 0, 140, 0.09, 0.8);
    t.air(0, 0.014, 'bp', [t.near(2100)], { gain: 0.4, q: 0.7 });
    t.room(0.18, 0.5);
  } },
  armor_clang: { peak: -12, seconds: 0.95, takes: 3, make: (t) => {
    t.ring(0, PLATE, { gain: 1, loose: 0.03 });
    t.ring(0.012, PLATE.map(([f, a, l]) => [f * 1.51, a, l * 0.7]), { gain: 0.35, loose: 0.03, pan: 0.2 });
    thump(t, 0, 128, 0.08, 0.5);
    t.air(0, 0.01, 'bp', [2300], { gain: 0.3, q: 0.7 });
    t.room(0.25, 0.8);
  } },
  player_hurt: { peak: -7, seconds: 0.6, takes: 4, make: (t) => {
    thump(t, 0, 84, 0.24, 1);
    t.air(0, 0.07, 'lp', [t.near(760), 260], { gain: 1.8, q: 0.8 });
    t.tone(0.01, 0.2, t.near(250), t.near(135), { gain: 0.6, grit: 0.6, slide: 0.07, rise: 0.012 });
    t.air(0, 0.012, 'bp', [1700], { gain: 0.9, q: 0.7 });
    t.room(0.2, 0.5);
  } },
  monster_death: { peak: -9, seconds: 1.25, takes: 4, make: (t) => {
    const f = t.near(150, 0.14);
    t.tone(0, 0.5, f, f * 0.36, { gain: 0.42, grit: 0.9, slide: 0.24, rise: 0.03, shake: t.near(23), curve: 1.6 });
    t.air(0, 0.5, 'bp', [t.near(900), 480, 260], { gain: 0.55, q: 1.6, rise: 0.05, curve: 1.6 });
    const fall = t.near(0.42);
    thump(t, fall, 78, 0.26, 0.7);
    t.air(fall, 0.12, 'lp', [900, 300], { gain: 1.4 });
    thump(t, fall + 0.11, 74, 0.16, 0.45);
    t.room(0.22, 0.7);
  } },
  footstep: { peak: -19, seconds: 0.75, takes: 4, make: (t) => {
    for (const [at, g, pan] of [[0, 1, -0.12], [t.near(0.33), 0.8, 0.12]]) {
      thump(t, at, 92, 0.07, g * 0.8);
      t.air(at, 0.04, 'bp', [t.near(520, 0.15)], { gain: g * 0.6, q: 0.8, pan });
      t.air(at + 0.045, 0.06, 'bp', [t.near(1500, 0.15), 900], { gain: g * 0.2, q: 0.9, rise: 0.02, pan });
    }
    t.room(0.35, 0.9, 1800);
  } },

  coin: { peak: -17, seconds: 0.8, takes: 4, make: (t) => {
    const n = 4 + Math.floor(t.rng() * 3);
    for (let i = 0; i < n; i++) coinDrop(t, i * t.near(0.055, 0.35), t.near(0.9 - i * 0.1, 0.2), spread(t.rng) * 0.4);
    t.room(0.18, 0.5);
  } },
  loot: { peak: -14, seconds: 1.5, takes: 3, make: (t) => {
    t.air(0, 0.12, 'bp', [700, 1400, 800], { gain: 0.35, q: 0.7, rise: 0.05 });
    t.ring(0.09, WOOD, { gain: 0.5 });
    t.ring(0.1, STEEL.map(([f, a, l]) => [f * 0.8, a, l * 0.5]), { gain: 0.1 });
    t.play('harp', 76, 0.16, 0.9, 0.7, { pan: -0.15 }).play('harp', 73, 0.27, 0.9, 0.6, { pan: 0.1 }).play('harp', 81, 0.38, 0.9, 0.7, { pan: 0.2 });
    t.room(0.3, 1);
  } },

  /** The theme's first four notes in the major, then the chord they were asking for. */
  level_up_sting: { peak: -9, seconds: 3.2, takes: 1, make: (t) => {
    const notes: Array<[number, number]> = [[69, 0], [73, 0.24], [71, 0.36], [76, 0.52]];
    for (const [m, at] of notes) t.play('harp', m, at, 1.6, 0.8, { pan: (m - 72) / 20 }).play('glass', m + 12, at, 1.4, 0.35, { pan: 0.2 });
    for (const m of [57, 64, 69, 73]) t.play('strings', m, 0.42, 1.4, 0.42, { rise: 0.3, fall: 0.9 });
    t.play('basses', 45, 0.5, 1.2, 0.5, { rise: 0.15, fall: 0.8 }).play('timpani', 45, 0.52, 1.5, 0.35);
    t.play('bell', 81, 0.52, 1.8, 0.14);
    t.room(0.4, 1.8);
  } },
  /** Relief, no parade: the last three notes of the theme over a chord that isn't home yet. */
  victory_sting: { peak: -9, seconds: 3.6, takes: 1, make: (t) => {
    t.play('gran', 60, 0, 1.6, 0.12).play('timpani', 41, 0, 1.6, 0.4);
    for (const [m, at] of [[76, 0.04], [74, 0.42], [69, 0.8]]) t.play('cello', m - 12, at, m === 69 ? 1.6 : 0.4, 0.8, { rise: 0.05, fall: 0.6 }).play('piano', m, at, 1.6, 0.55);
    for (const m of [53, 60, 64]) t.play('strings', m, 0.02, 2.2, 0.4, { rise: 0.25, fall: 1 });
    t.play('horn', 53, 0.02, 1.6, 0.28, { rise: 0.12, fall: 0.8, cutoff: 1300 }).play('basses', 41, 0.02, 2, 0.5, { rise: 0.1, fall: 1 });
    t.room(0.4, 2);
  } },
  death_sting: { peak: -6.5, seconds: 4.4, takes: 1, make: (t) => {
    t.play('gran', 60, 0, 2, 0.16).play('tamtam', 60, 0, 3, 0.35);
    t.play('piano', 29, 0, 3, 0.8).play('piano', 41, 0.02, 3, 0.6).play('piano', 44, 0.03, 3, 0.4);
    t.play('cello', 60, 0.12, 0.85, 0.7, { rise: 0.08, fall: 0.3 }).play('cello', 56, 0.95, 0.75, 0.62, { rise: 0.08, fall: 0.3 }).play('cello', 55, 1.7, 1.2, 0.55, { rise: 0.1, fall: 1.1 });
    for (const m of [53, 56, 60]) t.play('choir', m, 0.2, 2, 0.3, { rise: 0.8, fall: 1.6 });
    t.play('gran', 60, 1.5, 1, 0.07).play('gran', 60, 2.3, 1, 0.04);
    t.room(0.35, 2.4);
  } },
  /** Up out of the water: breath, then the Grove's theme on glass. */
  reincarnation_sting: { peak: -10, seconds: 4.6, takes: 1, make: (t) => {
    t.air(0, 0.7, 'bp', [260, 700, 420], { gain: 0.12, q: 0.8, rise: 0.4 });
    t.play('basses', 40, 0, 2.6, 0.45, { rise: 0.6, fall: 1.4 });
    for (const m of [52, 59, 64, 67]) t.play('choir', m, 0.15, 2.4, 0.32, { rise: 0.9, fall: 1.6 });
    for (const [m, at] of [[64, 0.5], [67, 1.1], [66, 1.3], [71, 1.7]]) t.play('glass', m + 12, at, 2, 0.6, { pan: (m - 67) / 12 }).play('harp', m, at, 1.6, 0.6, { pan: (66 - m) / 14 });
    t.room(0.45, 2.6);
  } },

  shrine_chime: { peak: -14, seconds: 2, takes: 2, make: (t) => {
    t.play('glass', 81, 0, 1.3, 0.8, { pan: -0.15 }).play('glass', 88, 0.09, 1.2, 0.65, { pan: 0.2 }).play('box', 93, 0.09, 0.8, 0.2);
    t.room(0.35, 1.5);
  } },
  heal_chime: { peak: -15, seconds: 2.1, takes: 2, make: (t) => {
    for (const [m, at] of [[69, 0], [76, 0.07], [73, 0.15]]) t.play('harp', m, at, 1.1, 0.65, { pan: (m - 72) / 14 });
    for (const m of [57, 64, 73]) t.play('choir', m, 0.02, 0.6, 0.42, { rise: 0.22, fall: 0.9 });
    t.play('glass', 85, 0.17, 0.9, 0.25);
    t.room(0.35, 1.4);
  } },
  /** Three notes of the theme upside down, in the lowest brass, then the drop into the fight. */
  boss_intro: { peak: -5, seconds: 4, takes: 1, make: (t) => {
    t.play('tamtam', 60, 0, 3, 0.6).play('gran', 60, 0, 1.6, 0.16).play('gran', 60, 1.4, 1.6, 0.13).play('taiko', 60, 2.3, 1, 0.09).play('taiko', 60, 2.55, 1, 0.12);
    for (const [m, at, len] of [[50, 0.05, 1.25], [46, 1.4, 0.55], [48, 2, 0.75]]) {
      t.play('horn', m, at, len, 0.75, { rise: 0.1, fall: 0.35, cutoff: 1700 }).play('horn', m - 12, at, len, 0.55, { rise: 0.1, fall: 0.35, cutoff: 1100 }).play('basses', m - 12, at, len, 0.6, { rise: 0.08, fall: 0.3 });
    }
    for (const m of [50, 51, 57]) t.play('choir', m + 12, 0.6, 2, 0.3, { rise: 1.4, fall: 0.6 });
    for (const m of [57, 62, 63]) t.play('tremolo', m, 1.2, 1.5, 0.3, { rise: 1.3, fall: 0.25 });
    t.room(0.35, 2);
  } },
  boss_phase: { peak: -5.5, seconds: 2.4, takes: 2, make: (t) => {
    t.play('gran', 60, 0, 1.6, 0.18).play('tamtam', 60, 0, 1.6, 0.6);
    for (const m of [38, 45, 51]) t.play('horn', m, 0.01, 0.7, 0.6, { rise: 0.05, fall: 0.6, cutoff: 1900 });
    t.play('taiko', 60, 0.36, 1, 0.09).play('taiko', 60, 0.54, 1, 0.12);
    t.tone(0, 0.8, 95, 48, { gain: 0.35, grit: 0.8, slide: 0.25, shake: 19 });
    t.room(0.35, 1.6);
  } },

  spell_fire: { peak: -8, seconds: 1.3, takes: 3, make: (t) => {
    t.air(0, t.near(0.85), 'lp', [240, 1300, 520, 220], { gain: 1, q: 0.8, rise: 0.05, curve: 2 });
    t.air(0.02, 0.6, 'bp', [500, 1700, 800], { gain: 0.45, q: 0.8, rise: 0.09, curve: 2.4 });
    thump(t, 0, 62, 0.3, 0.7);
    t.grains(0.05, 0.85, 34, (at, x) => t.air(at, t.near(0.009, 0.4), 'bp', [t.near(2300, 0.4)], { gain: t.near(0.6, 0.5) * (1 - x * 0.7), q: 2.2, pan: spread(t.rng) * 0.7 }));
    t.room(0.2, 0.8);
  } },
  spell_ice: { peak: -10, seconds: 1.5, takes: 3, make: (t) => {
    t.air(0, 0.012, 'bp', [2800], { gain: 0.7, q: 0.8 });
    for (const [m, a] of [[1, 1], [1.34, 0.7], [1.83, 0.5], [2.41, 0.3]]) t.ring(0.002, [[1180 * m, a, 0.8 / m]], { gain: 0.4, loose: 0.03, pan: spread(t.rng) * 0.5 });
    t.grains(0.02, 0.5, 20, (at, x) => { const f = t.near(3300 - x * 1500, 0.22); t.ring(at, [[f, 1, 0.12], [f * 1.61, 0.4, 0.07]], { gain: 0.26 * (1 - x * 0.7), pan: spread(t.rng) * 0.7 }); });
    t.air(0, 0.6, 'bp', [1900, 1000, 600], { gain: 0.2, q: 0.9, rise: 0.08 });
    thump(t, 0, 120, 0.09, 0.35);
    t.room(0.35, 1.2);
  } },
  spell_lightning: { peak: -6.5, seconds: 1.5, takes: 4, make: (t) => {
    let at = 0;
    for (let i = 0; i < 6; i++) {
      t.air(at, t.near(0.03, 0.3), 'hp', [t.near(1100, 0.2), 500], { gain: 0.95 - i * 0.12, q: 0.7, rise: 0.0008, pan: spread(t.rng) * 0.6 });
      at += t.near(0.034, 0.5);
    }
    t.tone(0, 0.2, 58, 118, { gain: 0.3, grit: 1, shake: 61, curve: 2 });
    t.air(0.03, 1, 'lp', [420, 170, 90], { gain: 1.1, q: 0.7, rise: 0.03, curve: 2.2 });
    thump(t, 0, 52, 0.35, 0.8);
    t.room(0.3, 1.3);
  } },
  spell_thunder: { peak: -8, seconds: 1.8, takes: 3, make: (t) => {
    t.air(0, 0.03, 'bp', [1500, 700], { gain: 1.8, q: 0.6 });
    thump(t, 0, 54, 0.7, 1.1);
    t.air(0, 1.3, 'lp', [900, 320, 180, 110], { gain: 2.2, q: 0.7, rise: 0.02, curve: 2 });
    for (let i = 0; i < 3; i++) t.air(t.near(0.18 + i * 0.16), 0.3, 'lp', [420, 160], { gain: 1.2 - i * 0.28, rise: 0.04, pan: spread(t.rng) * 0.5 });
    t.room(0.3, 1.6, 1600);
  } },
  spell_arcane: { peak: -11, seconds: 1.5, takes: 3, make: (t) => {
    const f = hz(57) * cents(spread(t.rng) * 60);
    t.tone(0, 0.5, f, f * 2, { gain: 0.4, rise: 0.08, slide: 0.12, curve: 2 }).tone(0.02, 0.55, f * 1.5, f * 3, { gain: 0.3, rise: 0.1, slide: 0.14, curve: 2, shake: 9, pan: -0.4 }).tone(0.02, 0.55, f * 1.503 * 1.5, f * 4.49, { gain: 0.16, rise: 0.12, slide: 0.16, curve: 2, shake: 11, pan: 0.4 });
    t.ring(0.12, [[f * 6, 1, 0.7], [f * 9.02, 0.4, 0.5]], { gain: 0.2 });
    t.air(0, 0.45, 'bp', [500, 1500, 900], { gain: 0.25, q: 1.2, rise: 0.12 });
    thump(t, 0.1, 86, 0.16, 0.4);
    t.room(0.35, 1.2);
  } },
  spell_holy: { peak: -14, seconds: 2.4, takes: 2, make: (t) => {
    for (const m of [62, 69, 74, 78]) t.play('choir', m, 0, 0.8, 0.5, { rise: 0.12, fall: 1 });
    t.play('bell', 74, 0, 1.6, 0.4).play('glass', 86, 0.05, 1.3, 0.4, { pan: 0.2 }).play('harp', 78, 0.03, 1.2, 0.4, { pan: -0.2 });
    t.room(0.4, 1.8);
  } },
  spell_debuff: { peak: -12, seconds: 1.1, takes: 3, make: (t) => {
    const f = t.near(300);
    t.tone(0, 0.7, f, f * 0.5, { gain: 0.6, grit: 0.4, rise: 0.04, slide: 0.25, shake: 13, curve: 1.8, pan: -0.25 }).tone(0, 0.7, f * 1.06, f * 0.52, { gain: 0.6, grit: 0.4, rise: 0.04, slide: 0.27, shake: 13, curve: 1.8, pan: 0.25 });
    t.air(0, 0.6, 'bp', [1300, 600, 300], { gain: 0.35, q: 1.5, rise: 0.05 });
    thump(t, 0, 78, 0.2, 0.5);
    t.room(0.3, 1);
  } },
  spell_poison: { peak: -12, seconds: 1.1, takes: 3, make: (t) => {
    t.grains(0, 0.6, 15, (at, x) => { const f = t.near(300 + x * 160, 0.3); t.tone(at, t.near(0.055, 0.3), f, f * 1.9, { gain: 0.6 * (1 - x * 0.6), rise: 0.006, slide: 0.03, pan: spread(t.rng) * 0.6 }); });
    t.air(0, 0.7, 'bp', [800, 1500, 900], { gain: 0.35, q: 0.8, rise: 0.09 });
    t.tone(0, 0.5, 170, 92, { gain: 0.4, grit: 0.3, slide: 0.15, rise: 0.02, shake: 8 });
    t.room(0.25, 0.8);
  } },
  spell_acid: { peak: -11, seconds: 1.2, takes: 3, make: (t) => {
    t.air(0, 0.05, 'bp', [1100, 600], { gain: 0.8, q: 0.7 });
    t.grains(0, 0.9, 80, (at, x) => t.air(at, t.near(0.012, 0.5), 'bp', [t.near(2500, 0.35)], { gain: t.near(0.5, 0.5) * (1 - x), q: 1.6, pan: spread(t.rng) * 0.7 }));
    t.air(0, 0.9, 'bp', [2600, 1900, 1400], { gain: 0.3, q: 0.8, rise: 0.04 });
    thump(t, 0, 98, 0.12, 0.6);
    t.room(0.2, 0.7);
  } },
  spell_necrotic: { peak: -9, seconds: 1.9, takes: 3, make: (t) => {
    for (const m of [45, 46, 52]) t.play('choir', m + 6, 0, 0.6, 0.5, { rise: 0.35, fall: 0.7, cutoff: 900 });
    t.tone(0, 0.9, 74, 41, { gain: 0.7, grit: 0.7, rise: 0.06, slide: 0.3, shake: 15, curve: 1.7 });
    t.air(0, 0.9, 'bp', [350, 1100, 500], { gain: 0.35, q: 2, rise: 0.4, curve: 1.6 });
    thump(t, 0.36, 50, 0.4, 0.8);
    t.room(0.35, 1.5, 1800);
  } },

  buff_surge: { peak: -13, seconds: 1.4, takes: 3, make: (t) => {
    t.play('taiko', 60, 0, 0.8, 0.13).play('taiko', 60, 0.13, 0.8, 0.08);
    for (const m of [50, 57, 62]) t.play('horn', m, 0.02, 0.42, 0.45, { rise: 0.1, fall: 0.5, cutoff: 1900 });
    t.air(0, 0.4, 'bp', [300, 1100], { gain: 0.2, q: 0.9, rise: 0.25 });
    t.room(0.3, 1);
  } },
  second_wind: { peak: -11, seconds: 1.8, takes: 2, make: (t) => {
    t.air(0, 0.5, 'bp', [500, 1500, 1000], { gain: 0.3, q: 1.1, rise: 0.32, curve: 1.4 });
    for (const m of [50, 57, 66]) t.play('strings', m, 0.2, 0.6, 0.55, { rise: 0.3, fall: 0.8 });
    t.play('gran', 60, 0.42, 1, 0.09).play('harp', 74, 0.42, 1, 0.45);
    t.room(0.3, 1.2);
  } },
  enemy_cast: { peak: -11.5, seconds: 1.5, takes: 3, make: (t) => {
    for (const m of [51, 52, 58]) t.play('tremolo', m, 0, 0.42, 0.55, { rise: 0.38, fall: 0.35 });
    t.air(0, 0.5, 'bp', [260, 900], { gain: 0.4, q: 1.4, rise: 0.4, curve: 1 });
    thump(t, 0.42, 54, 0.4, 0.9);
    t.tone(0.42, 0.35, 190, 78, { gain: 0.4, grit: 0.6, slide: 0.12 });
    t.room(0.3, 1.2);
  } },
};

/**
 * How much faster each one goes than it was written. What is heard many times in a run is over in about half a second:
 * chimes and spells used to ring for one or two, on top of whatever came next.
 */
const PACE: Partial<Record<SfxId, number>> = {
  dice_clack: 0.7, crit_hit: 0.85, monster_death: 0.75, footstep: 0.7, coin: 0.8, loot: 0.45, shrine_chime: 0.4, heal_chime: 0.42, second_wind: 0.42, buff_surge: 0.55, enemy_cast: 0.58,
  spell_fire: 0.65, spell_ice: 0.85, spell_lightning: 0.75, spell_thunder: 0.6, spell_arcane: 0.7, spell_holy: 0.33, spell_debuff: 0.8, spell_poison: 0.7, spell_acid: 0.68, spell_necrotic: 0.5,
  level_up_sting: 0.6, victory_sting: 0.55, death_sting: 0.65, reincarnation_sting: 0.6, boss_intro: 0.62, boss_phase: 0.6,
};

/** One finished take, levelled to its peak. */
export function renderEffect(id: SfxId, take: number): Zone {
  const fx = EFFECTS[id];
  const pace = PACE[id] ?? 1, tape = new Tape(fx.seconds, makeRng(hashSeed(`${id}/${take}`)), pace);
  fx.make(tape);
  const channels = [tape.left, tape.right];
  let top = 1e-6;
  for (const ch of channels) {
    fadeEdges(ch, SR, 0.0005, Math.min(0.5, fx.seconds * pace * 0.3));
    for (const v of ch) top = Math.max(top, Math.abs(v));
  }
  const k = db(fx.peak) / top;
  for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] *= k;
  return { channels, sampleRate: SR };
}
