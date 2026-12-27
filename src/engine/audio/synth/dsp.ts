/** Small signal toolkit for the sample makers. Pure math: runs in a worker, in Node and in tests. */

export type Rng = () => number;

export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Roughly normal, mean 0, most values inside ±1. */
export const spread = (rng: Rng): number => (rng() + rng() + rng() - 1.5) / 0.75;

export const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
export const cents = (c: number): number => 2 ** (c / 1200);
export const db = (d: number): number => 10 ** (d / 20);

/** A resonance on a log-frequency axis, in dB at its centre. */
export function peak(f: number, centre: number, gainDb: number, q: number): number {
  const x = Math.log2(f / centre) * q;
  return gainDb / (1 + x * x);
}

/** RBJ biquad, run sample by sample. */
export class Biquad {
  private z1 = 0;
  private z2 = 0;
  private b0 = 1;
  private b1 = 0;
  private b2 = 0;
  private a1 = 0;
  private a2 = 0;

  constructor(type: 'lp' | 'hp' | 'bp', sr: number, f: number, q = 0.707) {
    this.set(type, sr, f, q);
  }

  set(type: 'lp' | 'hp' | 'bp', sr: number, f: number, q = 0.707): void {
    const w = (2 * Math.PI * Math.min(f, sr * 0.47)) / sr;
    const c = Math.cos(w);
    const alpha = Math.sin(w) / (2 * q);
    const a0 = 1 + alpha;
    if (type === 'bp') {
      this.b0 = alpha / a0;
      this.b1 = 0;
      this.b2 = -alpha / a0;
    } else {
      const k = type === 'lp' ? 1 - c : 1 + c;
      this.b0 = k / 2 / a0;
      this.b1 = (type === 'lp' ? k : -k) / a0;
      this.b2 = k / 2 / a0;
    }
    this.a1 = (-2 * c) / a0;
    this.a2 = (1 - alpha) / a0;
  }

  run(x: number): number {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
}

/** One cycle of a wave from its harmonic levels, with one guard sample. */
export const TABLE = 2048;

export function cycle(levels: number[], phases: number[]): Float32Array {
  const out = new Float32Array(TABLE + 1);
  for (let k = 0; k < levels.length; k++) {
    if (levels[k] < 1e-5) continue;
    const w = (2 * Math.PI * (k + 1)) / TABLE;
    // Rotation instead of a sine call per sample.
    const cr = Math.cos(w);
    const ci = Math.sin(w);
    let re = Math.cos(phases[k]) * levels[k];
    let im = Math.sin(phases[k]) * levels[k];
    for (let i = 0; i < TABLE; i++) {
      out[i] += im;
      const t = re * cr - im * ci;
      im = re * ci + im * cr;
      re = t;
    }
  }
  out[TABLE] = out[0];
  return out;
}

/**
 * Add a decaying sine to `out`. The two rates give a struck string its bright
 * start and long tail: `share` of the energy dies with t60a, the rest with t60b.
 */
export function addMode(
  out: Float32Array,
  sr: number,
  f: number,
  level: number,
  t60a: number,
  t60b: number,
  share: number,
  phase: number,
  from = 0,
): void {
  if (f >= sr * 0.46 || level < 1e-6) return;
  const w = (2 * Math.PI * f) / sr;
  const cr = Math.cos(w);
  const ci = Math.sin(w);
  let re = Math.cos(phase);
  let im = Math.sin(phase);
  const da = 0.001 ** (1 / (t60a * sr));
  const dbb = 0.001 ** (1 / (t60b * sr));
  let a = level * share;
  let b = level * (1 - share);
  for (let i = from; i < out.length; i++) {
    out[i] += im * (a + b);
    const t = re * cr - im * ci;
    im = re * ci + im * cr;
    re = t;
    a *= da;
    b *= dbb;
    if (a + b < 1e-6) break;
  }
}

/** Loudness of the strongest 300 ms, weighted the way the ear hears: little sub, a lift above 1.5 kHz. */
export function heardLevel(channels: Float32Array[], sr: number, from = 0): number {
  let sum: Float64Array | null = null;
  const win = Math.floor(0.3 * sr);
  const n = channels[0].length - from;
  for (const ch of channels) {
    const hp = new Biquad('hp', sr, 110, 0.5);
    const lift = new Biquad('hp', sr, 1700, 0.6);
    sum ??= new Float64Array(Math.max(1, Math.ceil(n / win)));
    for (let i = 0; i < n; i++) {
      const x = ch[from + i];
      const y = hp.run(x) + 0.5 * lift.run(x);
      sum[Math.floor(i / win)] += y * y;
    }
  }
  let top = 0;
  for (const s of sum ?? []) top = Math.max(top, s / win);
  return Math.sqrt(top);
}

export function scale(channels: Float32Array[], by: number): void {
  for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] *= by;
}

/** Half-cosine fades so that a cut never clicks. */
export function fadeEdges(ch: Float32Array, sr: number, inS: number, outS: number): void {
  const a = Math.floor(inS * sr);
  for (let i = 0; i < a; i++) ch[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / a);
  const b = Math.min(ch.length, Math.floor(outS * sr));
  for (let i = 0; i < b; i++) ch[ch.length - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / b);
}
