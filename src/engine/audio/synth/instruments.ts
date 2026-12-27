/**
 * The orchestra. Every instrument is computed once per sampled pitch into a
 * short buffer (a zone); the player then only pitches and shapes that buffer,
 * so a full arrangement costs a few dozen buffer voices in the browser.
 */
import { Biquad, addMode, cents, cycle, db, fadeEdges, hashSeed, heardLevel, hz, makeRng, peak, scale, spread, TABLE, type Rng } from './dsp';

export interface Zone {
  channels: Float32Array[];
  sampleRate: number;
  /** Seconds. Absent for sounds that die on their own. */
  loop?: [number, number];
}

export interface Instrument {
  /** Semitones between sampled pitches. 0 = unpitched. */
  step: number;
  lo: number;
  hi: number;
  /** Takes per pitch, played in turn, so that repeats differ. */
  takes: number;
  attack: number;
  release: number;
  /** Low-pass over the voice: cutoff at full velocity, octaves lost at the softest. */
  tone?: { cutoff: number; octaves: number; bloom?: number };
  render: (midi: number, rng: Rng) => Zone;
}

/** Every zone is levelled to this heard loudness, so a part's level means the same for all of them. */
const ZONE_LEVEL = 0.1;

const BLOCK = 32;

interface Sustained {
  sr: number;
  players: number;
  detune: number;
  width: number;
  vib: { hz: number; cents: number; onset: number };
  drift: number;
  /** Seconds before the loop, and the loop itself. */
  lead: number;
  loop: number;
  /** Level of harmonic k (1-based) sounding at f. */
  level: (f: number, k: number) => number;
  /** Each player's throat or box is a little larger or smaller. */
  size?: number;
  breath: { db: number; lo: number; hi: number };
  scoop?: number;
  trem?: number;
}

/**
 * Bowed, blown and sung sounds. Every player reads a wave table; vibrato moves
 * between two tables built a little below and above pitch, so the resonances of
 * the body stay still while the note moves under them. All motion repeats a
 * whole number of times per loop, which makes the loop seamless.
 */
function sustained(midi: number, rng: Rng, s: Sustained): Zone {
  // Movement is computed once per block and drawn as straight lines between: the ear can't tell, the CPU can.
  const leadN = Math.round((s.lead * s.sr) / BLOCK) * BLOCK;
  const loopN = Math.round((s.loop * s.sr) / BLOCK) * BLOCK;
  const n = leadN + loopN;
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const loopS = loopN / s.sr;
  const f0 = hz(midi);
  const count = Math.min(56, Math.floor((s.sr * 0.42) / f0));
  const phases = Array.from({ length: count }, () => (rng() - 0.5) * 1.6);
  const swing = Math.max(s.vib.cents, 6);
  const bodies = s.size ? Math.min(4, s.players) : 1;
  const tables = Array.from({ length: bodies }, (_, b) => {
    const size = s.size ? 2 ** (((b / Math.max(1, bodies - 1)) * 2 - 1) * s.size) : 1;
    return [-swing, swing].map((c) =>
      cycle(
        Array.from({ length: count }, (_, k) => s.level(f0 * (k + 1) * cents(c) * size, k + 1)),
        phases,
      ),
    );
  });
  const turns = (rate: number) => Math.max(1, Math.round(rate * loopS)) / loopS;

  for (let p = 0; p < s.players; p++) {
    const [low, high] = tables[p % bodies];
    const place = s.players === 1 ? 0 : (p / (s.players - 1)) * 2 - 1;
    const pan = ((place * s.width + 1) * Math.PI) / 4;
    const gl = Math.cos(pan) / Math.sqrt(s.players);
    const gr = Math.sin(pan) / Math.sqrt(s.players);
    const f = Math.round(f0 * cents(s.players === 1 ? 0 : spread(rng) * s.detune) * loopS) / loopS;
    const vibHz = turns(s.vib.hz * (1 + spread(rng) * 0.07));
    const vibDepth = cents(s.vib.cents * (1 + (s.players > 1 ? spread(rng) * 0.3 : 0))) - 1;
    const driftA = turns(0.3 + rng() * 0.5);
    const driftB = turns(0.8 + rng() * 0.9);
    const driftDepth = cents(s.drift) - 1;
    const tremHz = s.trem ? turns(s.trem * (1 + spread(rng) * 0.08)) : 0;
    const ph = [rng(), rng(), rng(), rng(), rng()].map((x) => x * 2 * Math.PI);
    const scoop = s.scoop ? cents(-s.scoop) - 1 : 0;
    const span = cents(swing) - 1;
    const w = (2 * Math.PI) / s.sr;
    /** Step, table mix and level at sample i. */
    const move = (i: number): [number, number, number] => {
      const t = i / s.sr;
      const on = Math.min(1, Math.max(0, (t - s.vib.onset * 0.35) / Math.max(0.05, s.vib.onset)));
      const vib = Math.sin(w * vibHz * i + ph[0]) * vibDepth * on * on * (3 - 2 * on);
      const slow = Math.sin(w * driftA * i + ph[1]);
      const wander = (slow + Math.sin(w * driftB * i + ph[2])) * 0.5 * driftDepth;
      const bend = vib + wander + (t < 0.4 ? scoop * Math.exp(-t / 0.045) : 0);
      let amp = 1 + 0.1 * Math.sin(w * driftB * i + ph[3]) + 0.05 * slow;
      if (tremHz) amp *= 0.3 + 0.7 * Math.abs(Math.sin(w * tremHz * i + ph[3]));
      return [(f * (1 + bend) * TABLE) / s.sr, Math.min(1, Math.max(0, 0.5 + (0.5 * vib) / span)), amp];
    };
    let phase = rng() * TABLE;
    let [step, mix, amp] = move(0);
    for (let at = 0; at < n; at += BLOCK) {
      const [step1, mix1, amp1] = move(at + BLOCK);
      const ds = (step1 - step) / BLOCK;
      const dm = (mix1 - mix) / BLOCK;
      const da = (amp1 - amp) / BLOCK;
      for (let i = at; i < at + BLOCK; i++) {
        phase += step;
        while (phase >= TABLE) phase -= TABLE;
        const j = phase | 0;
        const fr = phase - j;
        const a = low[j] + (low[j + 1] - low[j]) * fr;
        const b = high[j] + (high[j + 1] - high[j]) * fr;
        const y = (a + (b - a) * mix) * amp;
        left[i] += y * gl;
        right[i] += y * gr;
        step += ds;
        mix += dm;
        amp += da;
      }
      step = step1;
      mix = mix1;
      amp = amp1;
    }
  }

  const channels = s.players === 1 ? [left] : [left, right];
  scale(channels, ZONE_LEVEL / Math.max(1e-6, heardLevel(channels, s.sr, leadN)));
  for (const ch of channels) {
    const hp = new Biquad('hp', s.sr, s.breath.lo);
    const lp = new Biquad('lp', s.sr, s.breath.hi);
    const air = new Float32Array(n);
    for (let i = 0; i < n; i++) air[i] = lp.run(hp.run(rng() * 2 - 1)) * ZONE_LEVEL * db(s.breath.db);
    const seam = Math.min(leadN, Math.floor(0.25 * s.sr));
    for (let i = 0; i < seam; i++) {
      const x = i / seam;
      const at = n - seam + i;
      air[at] = air[at] * Math.sqrt(1 - x) + air[at - loopN] * Math.sqrt(x);
    }
    for (let i = 0; i < n; i++) ch[i] += air[i];
  }
  return { channels, sampleRate: s.sr, loop: [leadN / s.sr, n / s.sr] };
}

function struck(sr: number, seconds: number, make: (out: Float32Array) => void, fadeOut = 0.25): Zone {
  const out = new Float32Array(Math.floor(seconds * sr));
  make(out);
  fadeEdges(out, sr, 0.0008, fadeOut);
  scale([out], ZONE_LEVEL / Math.max(1e-6, heardLevel([out], sr)));
  return { channels: [out], sampleRate: sr };
}

/** A burst of filtered noise: hammer felt, a stick, a bow biting. */
function burst(out: Float32Array, sr: number, rng: Rng, level: number, centre: number, q: number, decay: number, attack = 0.001): void {
  const f = new Biquad('bp', sr, centre, q);
  const n = Math.min(out.length, Math.floor((attack + decay * 7) * sr));
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const env = t < attack ? t / attack : Math.exp(-(t - attack) / decay);
    out[i] += f.run(rng() * 2 - 1) * env * level * 3;
  }
}

/** A plucked string: a delay line that loses its highs a little on every pass. */
function pluck(out: Float32Array, sr: number, rng: Rng, f: number, o: { t60: number; dull: number; at: number; soft: number; level: number }): void {
  const period = sr / f - o.dull;
  const n = Math.floor(period - 0.2);
  const frac = period - n;
  const ap = (1 - frac) / (1 + frac);
  const line = new Float32Array(n);
  const lp = new Biquad('lp', sr, o.soft, 0.6);
  const top = Math.max(1, Math.floor(n * o.at));
  const finger = Float32Array.from(line, (_, i) => (i < top ? i / top : 1 - (i - top) / (n - top)) - 0.5 + (rng() - 0.5) * 0.35);
  // Filtered twice round, so that the wave meets its own beginning without a step.
  for (const v of finger) lp.run(v);
  for (let i = 0; i < n; i++) line[i] = lp.run(finger[i]);
  const mean = line.reduce((a, b) => a + b, 0) / n;
  for (let i = 0; i < n; i++) line[i] -= mean;
  const loss = 0.001 ** (1 / (f * o.t60));
  // The loop starts as if the string had been turning already: from zero, every period would carry a tick.
  let prev = line[n - 1];
  let apX = prev;
  let apY = prev;
  let j = 0;
  for (let i = 0; i < out.length; i++) {
    const x = line[j];
    out[i] += x * o.level;
    const d = loss * ((1 - o.dull) * x + o.dull * prev);
    prev = x;
    const y = ap * (d - apY) + apX;
    apX = d;
    apY = y;
    line[j] = y;
    j = j + 1 === n ? 0 : j + 1;
  }
}

/** Resonances of a wooden box, with enough small ones that vibrato makes the tone shimmer. */
function box(big: Array<[number, number, number]>, seed: string, cutoff: number): (f: number, k: number) => number {
  const rng = makeRng(hashSeed(seed));
  const small = Array.from({ length: 22 }, (_, i) => [180 * 2 ** (i * 0.24 + rng() * 0.1), spread(rng) * 3.2, 7] as const);
  return (f, k) => {
    let g = 0;
    for (const [c, d, q] of big) g += peak(f, c, d, q);
    for (const [c, d, q] of small) g += peak(f, c, d, q);
    const hush = 1 / (1 + (f / cutoff) ** 1.7);
    return (db(g) * hush) / k;
  };
}

const celloBox = box([[105, 3, 3], [195, 4, 3], [370, 3, 3], [620, 2, 3], [1000, -4, 2], [2200, 1.5, 2]], 'cello', 2100);
const violinBox = box([[280, 4, 4], [470, 4, 4], [560, 3, 4], [820, -3, 3], [1150, 1, 2], [2300, 2, 1.6]], 'violin', 3000);
const sectionBox = box([[120, 2, 2], [240, 3, 3], [480, 3, 2.5], [900, -2, 2], [2000, 1, 1.5]], 'section', 2000);
const shortBox = box([[120, 3, 2], [240, 4, 3], [480, 3, 2.5], [900, -1, 2], [2100, 3, 1.5]], 'short', 2700);

/** A vowel: the throat's resonances over a soft glottal slope. */
function vowel(formants: Array<[number, number, number]>, slope: number): (f: number, k: number) => number {
  return (f, k) => {
    let g = 0.03;
    for (const [c, level, width] of formants) g += level / (1 + ((f - c) / width) ** 2);
    return g / k ** slope;
  };
}

/** Singers open the first resonance to follow a high note. */
const singer = (midi: number, vowelName: 'oh' | 'ah') => {
  const f = hz(midi);
  const first = Math.max(vowelName === 'ah' ? 700 : 480, f * 1.05);
  return vowel(
    vowelName === 'ah'
      ? [[first, 1, 140], [Math.max(1150, first * 1.45), 0.85, 180], [2850, 0.24, 240], [3500, 0.12, 300]]
      : [[first, 1, 120], [Math.max(900, first * 1.55), 0.6, 170], [2750, 0.14, 220], [3400, 0.06, 280]],
    1,
  );
};

/** Hits on skin: the first mode drops in pitch as the skin settles. */
function skin(out: Float32Array, sr: number, f: number, drop: number, modes: Array<[number, number, number]>, level: number): void {
  for (const [ratio, amp, t60] of modes) {
    let phase = 0;
    const d = Math.log(1000) / t60;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr;
      const env = Math.exp(-d * t);
      if (env < 1e-4) break;
      phase += (2 * Math.PI * f * ratio * (1 + drop * Math.exp(-t / 0.028))) / sr;
      out[i] += Math.sin(phase) * env * amp * level;
    }
  }
}

const SKIN: Array<[number, number, number]> = [[1, 0.8, 0.6], [1.59, 0.45, 0.5], [2.14, 0.3, 0.34], [2.65, 0.18, 0.24], [3.16, 0.1, 0.18]];

const loose = (rng: Rng, by: number) => 1 + spread(rng) * by;

function drum(seconds: number, make: (out: Float32Array, sr: number, rng: Rng) => void): Omit<Instrument, 'attack' | 'release'> & { attack: number; release: number } {
  const sr = 32000;
  return {
    step: 0,
    lo: 0,
    hi: 127,
    takes: 4,
    attack: 0,
    release: 0.12,
    tone: { cutoff: 12000, octaves: 2 },
    render: (_, rng) => struck(sr, seconds, (out) => make(out, sr, rng), Math.min(0.3, seconds * 0.4)),
  };
}

export const INSTRUMENTS = {
  /** Felt piano: soft hammers, close, a long uneven ring. */
  piano: {
    step: 3,
    lo: 28,
    hi: 96,
    takes: 1,
    attack: 0,
    release: 0.3,
    tone: { cutoff: 11000, octaves: 2.4 },
    render: (m, rng) => {
      const sr = 32000;
      const f0 = hz(m);
      const stiff = Math.max(1.2e-4, 4e-4 * 2 ** ((m - 60) / 8));
      const ring = 9 * 2 ** (-(m - 60) / 19);
      return struck(sr, Math.min(6, Math.max(2.4, ring * 0.72)), (out) => {
        const felt = 850 + f0 * 1.5;
        for (let k = 1; k <= 34; k++) {
          const f = f0 * k * Math.sqrt(1 + stiff * k * k);
          if (f > 12000) break;
          const strike = 0.12 + Math.abs(Math.sin((Math.PI * k) / 8.4));
          const level = ((strike / k ** 0.75) * (f / (f + 70))) / (1 + (f / felt) ** 1.75);
          const long = ring / (1 + (f / 1500) ** 1.15);
          for (const side of [-1, 1]) {
            addMode(out, sr, f * cents(side * (0.45 + rng() * 0.35)), level * loose(rng, 0.12), long * 0.28, long, 0.68, rng() * 0.6 + (side > 0 ? 0 : 0.4));
          }
        }
        fadeEdges(out, sr, 0.0035, 0);
        burst(out, sr, rng, 0.11, 420 + f0 * 0.3, 0.8, 0.012, 0.002);
        burst(out, sr, rng, 0.03, 1500, 0.9, 0.005);
        burst(out, sr, rng, 0.012, 4800, 0.7, 0.004);
        addMode(out, sr, 92, 0.1, 0.12, 0.2, 0.8, 0);
      }, 0.9);
    },
  },
  /** Nylon strings, thumb and fingers. */
  guitar: {
    step: 3,
    lo: 38,
    hi: 84,
    takes: 1,
    attack: 0,
    release: 0.14,
    tone: { cutoff: 8500, octaves: 2 },
    render: (m, rng) => {
      const sr = 32000;
      return struck(sr, 3.2, (out) => {
        pluck(out, sr, rng, hz(m), { t60: 5.5 * 2 ** (-(m - 50) / 18), dull: 0.36, at: 0.2, soft: 4200, level: 1 });
        for (const [f, a, t] of [[103, 0.13, 0.22], [204, 0.12, 0.18], [398, 0.05, 0.1]]) addMode(out, sr, f, a, t, t * 1.4, 0.7, 0);
        burst(out, sr, rng, 0.05, 1900, 1.1, 0.004);
      }, 0.8);
    },
  },
  harp: {
    step: 3,
    lo: 36,
    hi: 96,
    takes: 1,
    attack: 0,
    release: 0.6,
    tone: { cutoff: 9000, octaves: 1.8 },
    render: (m, rng) => {
      const sr = 32000;
      return struck(sr, 3.6, (out) => {
        pluck(out, sr, rng, hz(m), { t60: 7 * 2 ** (-(m - 55) / 20), dull: 0.24, at: 0.4, soft: 2800 + hz(m), level: 1 });
        addMode(out, sr, 164, 0.06, 0.2, 0.3, 0.7, 0);
      }, 1);
    },
  },
  /** A section's fingers on the strings. */
  pizz: {
    step: 3,
    lo: 28,
    hi: 84,
    takes: 2,
    attack: 0,
    release: 0.1,
    tone: { cutoff: 6000, octaves: 1.8 },
    render: (m, rng) => {
      const sr = 24000;
      return struck(sr, 0.95, (out) => {
        for (const c of [-7, 0, 6]) {
          pluck(out, sr, rng, hz(m) * cents(c + spread(rng) * 3), { t60: 0.85 * 2 ** (-(m - 48) / 24), dull: 0.45, at: 0.3, soft: 3000, level: 0.6 });
        }
        addMode(out, sr, 118, 0.12, 0.08, 0.12, 0.7, 0);
        burst(out, sr, rng, 0.06, 700, 0.8, 0.006);
      }, 0.3);
    },
  },
  /** Music box: short steel tines. */
  box: {
    step: 4,
    lo: 60,
    hi: 103,
    takes: 1,
    attack: 0,
    release: 0.5,
    tone: { cutoff: 10000, octaves: 1.4 },
    render: (m, rng) => {
      const sr = 32000;
      const f = hz(m);
      return struck(sr, 2.4, (out) => {
        const t = 2.6 * 2 ** (-(m - 76) / 24);
        addMode(out, sr, f, 1, t * 0.4, t, 0.5, 0);
        addMode(out, sr, f * 1.0016, 0.35, t * 0.5, t, 0.5, 1);
        addMode(out, sr, f * 2.004, 0.1, t * 0.3, t * 0.5, 0.6, 0);
        addMode(out, sr, f * 6.27, 0.1, 0.08, 0.25, 0.7, 0);
        burst(out, sr, rng, 0.02, 3000, 1.2, 0.003);
      }, 0.8);
    },
  },
  /** Glass: slow to speak, rings for a long time. */
  glass: {
    step: 4,
    lo: 52,
    hi: 100,
    takes: 1,
    attack: 0.012,
    release: 1,
    render: (m, rng) => {
      const sr = 32000;
      const f = hz(m);
      return struck(sr, 4.4, (out) => {
        const t = 7 * 2 ** (-(m - 72) / 26);
        for (const [r, a, l] of [[1, 1, 1], [2.32, 0.13, 0.4], [4.25, 0.045, 0.2]]) {
          addMode(out, sr, f * r, a, t * l * 0.5, t * l, 0.4, 0);
          addMode(out, sr, f * r + 0.55 + rng() * 0.3, a * 0.5, t * l * 0.5, t * l, 0.4, 1.2);
        }
        fadeEdges(out, sr, 0.01, 0);
      }, 1.4);
    },
  },
  /** Bronze, with the minor third a real bell carries. */
  bell: {
    step: 5,
    lo: 36,
    hi: 84,
    takes: 1,
    attack: 0,
    release: 1.4,
    tone: { cutoff: 9000, octaves: 2 },
    render: (m, rng) => {
      const sr = 32000;
      const f = hz(m);
      return struck(sr, 5.5, (out) => {
        const partials = [[0.5, 0.5, 1], [1, 1, 0.8], [1.19, 0.65, 0.6], [1.5, 0.22, 0.5], [2, 0.75, 0.42], [2.52, 0.2, 0.25], [2.98, 0.24, 0.22], [4.1, 0.15, 0.14], [5.3, 0.07, 0.09]];
        for (const [r, a, l] of partials) {
          const t = 11 * l * 2 ** (-(m - 55) / 30);
          addMode(out, sr, f * r, a, t * 0.45, t, 0.5, 0);
          addMode(out, sr, f * r * 1.0009 + 0.25, a * 0.4, t * 0.45, t, 0.5, 2);
        }
        burst(out, sr, rng, 0.05, 1900, 0.8, 0.006);
      }, 1.8);
    },
  },
  strings: {
    step: 3,
    lo: 36,
    hi: 91,
    takes: 1,
    attack: 0.5,
    release: 0.7,
    tone: { cutoff: 7500, octaves: 1.6 },
    render: (m, rng) =>
      sustained(m, rng, { sr: 28000, players: 8, detune: 7, width: 0.8, vib: { hz: 5.5, cents: 11, onset: 0.2 }, drift: 5, lead: 0.5, loop: 3.4, level: sectionBox, size: 0.05, breath: { db: -36, lo: 1500, hi: 8000 } }),
  },
  basses: {
    step: 3,
    lo: 24,
    hi: 55,
    takes: 1,
    attack: 0.35,
    release: 0.5,
    tone: { cutoff: 2400, octaves: 1.4 },
    render: (m, rng) =>
      sustained(m, rng, { sr: 16000, players: 4, detune: 5, width: 0.35, vib: { hz: 4.6, cents: 6, onset: 0.3 }, drift: 4, lead: 0.5, loop: 3.4, level: celloBox, breath: { db: -38, lo: 300, hi: 1500 } }),
  },
  /** Bows shaking on the string. */
  tremolo: {
    step: 3,
    lo: 36,
    hi: 86,
    takes: 1,
    attack: 0.3,
    release: 0.4,
    tone: { cutoff: 6500, octaves: 1.8 },
    render: (m, rng) =>
      sustained(m, rng, { sr: 28000, players: 7, detune: 8, width: 0.85, vib: { hz: 5.5, cents: 4, onset: 0.2 }, drift: 5, lead: 0.4, loop: 2.6, level: sectionBox, size: 0.05, breath: { db: -28, lo: 1500, hi: 8000 }, trem: 6.2 }),
  },
  /** Short bows: the engine of a fight. */
  spic: {
    step: 3,
    lo: 28,
    hi: 86,
    takes: 3,
    attack: 0,
    release: 0.07,
    tone: { cutoff: 8000, octaves: 1.8 },
    render: (m, rng) => {
      const sr = 26000;
      const f = hz(m);
      const n = Math.floor(0.55 * sr);
      const count = Math.min(40, Math.floor((sr * 0.42) / f));
      const left = new Float32Array(n);
      const right = new Float32Array(n);
      const hold = 0.075 + 0.05 * 2 ** (-(m - 48) / 24);
      const table = cycle(Array.from({ length: count }, (_, k) => shortBox(f * (k + 1), k + 1)), Array.from({ length: count }, () => (rng() - 0.5) * 1.4));
      for (let p = 0; p < 6; p++) {
        const pan = (((p / 5) * 1.5 + 0.25) * Math.PI) / 4;
        const step = (f * cents(spread(rng) * 9) * TABLE) / sr;
        const late = Math.floor((0.002 + rng() * 0.012) * sr);
        let phase = rng() * TABLE;
        for (let i = late; i < n; i++) {
          const t = (i - late) / sr;
          const env = Math.min(1, t / 0.014) * Math.exp(-Math.max(0, t - 0.03) / hold);
          phase += step;
          while (phase >= TABLE) phase -= TABLE;
          const j = phase | 0;
          const y = (table[j] + (table[j + 1] - table[j]) * (phase - j)) * env;
          left[i] += y * Math.cos(pan);
          right[i] += y * Math.sin(pan);
        }
      }
      const ref = heardLevel([left, right], sr);
      burst(left, sr, rng, ref * 0.32, 1500, 0.7, 0.012, 0.004);
      burst(right, sr, rng, ref * 0.32, 1700, 0.7, 0.012, 0.004);
      for (const ch of [left, right]) fadeEdges(ch, sr, 0.001, 0.15);
      scale([left, right], (ZONE_LEVEL * 1.25) / Math.max(1e-6, heardLevel([left, right], sr)));
      return { channels: [left, right], sampleRate: sr };
    },
  },
  cello: {
    step: 3,
    lo: 36,
    hi: 76,
    takes: 1,
    attack: 0.09,
    release: 0.28,
    tone: { cutoff: 7000, octaves: 1.5 },
    render: (m, rng) =>
      sustained(m, rng, { sr: 32000, players: 1, detune: 0, width: 0, vib: { hz: 5.3, cents: 17, onset: 0.5 }, drift: 4, lead: 1, loop: 3, level: celloBox, breath: { db: -33, lo: 1200, hi: 7000 }, scoop: 14 }),
  },
  violin: {
    step: 3,
    lo: 55,
    hi: 93,
    takes: 1,
    attack: 0.08,
    release: 0.25,
    tone: { cutoff: 8500, octaves: 1.5 },
    render: (m, rng) =>
      sustained(m, rng, { sr: 32000, players: 1, detune: 0, width: 0, vib: { hz: 5.7, cents: 18, onset: 0.45 }, drift: 4, lead: 0.9, loop: 2.8, level: violinBox, breath: { db: -35, lo: 2000, hi: 9000 }, scoop: 12 }),
  },
  voice: {
    step: 2,
    lo: 55,
    hi: 86,
    takes: 1,
    attack: 0.12,
    release: 0.32,
    tone: { cutoff: 9500, octaves: 1 },
    render: (m, rng) =>
      sustained(m, rng, { sr: 32000, players: 1, detune: 0, width: 0, vib: { hz: 5.4, cents: 32, onset: 0.6 }, drift: 6, lead: 1, loop: 3, level: singer(m, m > 66 ? 'ah' : 'oh'), breath: { db: -34, lo: 1800, hi: 9000 }, scoop: 30 }),
  },
  choir: {
    step: 3,
    lo: 43,
    hi: 84,
    takes: 1,
    attack: 0.7,
    release: 0.9,
    tone: { cutoff: 7500, octaves: 1.2 },
    render: (m, rng) =>
      sustained(m, rng, { sr: 28000, players: 9, detune: 9, width: 0.95, vib: { hz: 5.2, cents: 20, onset: 0.3 }, drift: 9, lead: 0.5, loop: 3.6, level: singer(m, 'oh'), size: 0.12, breath: { db: -31, lo: 1800, hi: 8500 } }),
  },
  /** Low brass. Kept for elites, bosses and the Throne. */
  horn: {
    step: 3,
    lo: 34,
    hi: 72,
    takes: 1,
    attack: 0.07,
    release: 0.2,
    tone: { cutoff: 3600, octaves: 2, bloom: 0.14 },
    render: (m, rng) => {
      const edge = 520 + hz(m) * 2.2;
      return sustained(m, rng, { sr: 28000, players: 4, detune: 6, width: 0.6, vib: { hz: 4.8, cents: 4, onset: 0.4 }, drift: 5, lead: 0.5, loop: 3, level: (f, k) => (db(peak(f, 480, 4, 1.6)) / k ** 0.55) / (1 + (f / edge) ** 2.6), breath: { db: -38, lo: 500, hi: 2500 }, scoop: 22 });
    },
  },
  /** Two free reeds a hair apart: the merchant's squeezebox. */
  reed: {
    step: 3,
    lo: 43,
    hi: 86,
    takes: 1,
    attack: 0.045,
    release: 0.12,
    tone: { cutoff: 6000, octaves: 1.4 },
    render: (m, rng) =>
      sustained(m, rng, { sr: 28000, players: 2, detune: 5, width: 0.3, vib: { hz: 1.1, cents: 1.5, onset: 0.2 }, drift: 2, lead: 0.4, loop: 2.8, level: (f, k) => (db(peak(f, 850, 5, 1.5) + peak(f, 2100, 3, 2)) / k ** 0.85) / (1 + (f / 2400) ** 3) * (k % 2 ? 1 : 0.72), breath: { db: -36, lo: 1200, hi: 4000 } }),
  },
  flute: {
    step: 3,
    lo: 60,
    hi: 91,
    takes: 1,
    attack: 0.08,
    release: 0.2,
    render: (m, rng) => {
      const parts = [1, 0.32, 0.2, 0.06, 0.03, 0.012];
      return sustained(m, rng, { sr: 28000, players: 1, detune: 0, width: 0, vib: { hz: 4.7, cents: 9, onset: 0.6 }, drift: 5, lead: 0.9, loop: 3, level: (_, k) => parts[k - 1] ?? 0, breath: { db: -25, lo: Math.min(2200, hz(m) * 1.6), hi: 7500 }, scoop: 20 });
    },
  },
  /** Written on a fundamental one octave down, so the pedal pipe is part of the tone. */
  organ: {
    step: 4,
    lo: 36,
    hi: 84,
    takes: 1,
    attack: 0.09,
    release: 0.4,
    tone: { cutoff: 7000, octaves: 1 },
    render: (m, rng) => {
      const pipes: Record<number, number> = { 1: 0.45, 2: 1, 4: 0.6, 6: 0.26, 8: 0.32, 12: 0.1, 16: 0.12 };
      return sustained(m - 12, rng, { sr: 28000, players: 3, detune: 2.5, width: 0.7, vib: { hz: 1, cents: 0.5, onset: 0.1 }, drift: 1.5, lead: 0.4, loop: 3.4, level: (_, k) => pipes[k] ?? 0, breath: { db: -34, lo: 700, hi: 3000 } });
    },
  },
  timpani: {
    step: 3,
    lo: 34,
    hi: 55,
    takes: 2,
    attack: 0,
    release: 0.5,
    tone: { cutoff: 5000, octaves: 2.4 },
    render: (m, rng) => {
      const sr = 24000;
      return struck(sr, 2.2, (out) => {
        skin(out, sr, hz(m), 0.03, [[1, 1, 2], [1.5, 0.5, 1.4], [1.99, 0.32, 1], [2.44, 0.16, 0.7], [2.9, 0.08, 0.5]], 1);
        burst(out, sr, rng, 0.2, 240, 0.7, 0.014, 0.002);
      }, 0.7);
    },
  },
  taiko: drum(1.3, (out, sr, rng) => {
    skin(out, sr, 76 * loose(rng, 0.018), 0.28, SKIN, 1);
    burst(out, sr, rng, 0.62 * loose(rng, 0.2), 520, 0.6, 0.016);
    burst(out, sr, rng, 0.22, 1700, 0.8, 0.007);
  }),
  /** Big drum, played with a soft beater. */
  gran: drum(2, (out, sr, rng) => {
    skin(out, sr, 52 * loose(rng, 0.012), 0.14, [[1, 0.75, 1.1], [1.59, 0.6, 0.8], [2.14, 0.4, 0.5], [2.9, 0.2, 0.3]], 1);
    fadeEdges(out, sr, 0.007, 0);
    burst(out, sr, rng, 0.26, 260, 0.6, 0.03, 0.004);
  }),
  /** Hand on a frame drum. */
  frame: drum(0.8, (out, sr, rng) => {
    skin(out, sr, 96 * loose(rng, 0.02), 0.12, [[1, 1, 0.5], [1.59, 0.55, 0.3], [2.3, 0.32, 0.2], [3.4, 0.2, 0.12]], 1);
    burst(out, sr, rng, 0.2 * loose(rng, 0.3), 850, 0.7, 0.012);
  }),
  tom: drum(1, (out, sr, rng) => {
    skin(out, sr, 118 * loose(rng, 0.015), 0.2, SKIN, 1);
    burst(out, sr, rng, 0.26, 900, 0.7, 0.01);
  }),
  /** Field drum with the snares slack. */
  snare: drum(0.5, (out, sr, rng) => {
    skin(out, sr, 172 * loose(rng, 0.02), 0.1, [[1, 1, 0.2], [1.6, 0.6, 0.14], [2.3, 0.3, 0.1]], 1);
    burst(out, sr, rng, 0.5 * loose(rng, 0.15), 2100, 0.45, 0.045);
    burst(out, sr, rng, 0.3, 700, 0.6, 0.02);
  }),
  /** Wood on wood. */
  stick: drum(0.2, (out, sr, rng) => {
    const f = loose(rng, 0.03);
    for (const [m, a, t] of [[640, 1, 0.07], [1130, 0.6, 0.05], [1870, 0.25, 0.03]]) addMode(out, sr, m * f, a, t, t * 1.3, 0.6, 0);
    burst(out, sr, rng, 0.08, 1500, 0.8, 0.004);
  }),
  anvil: drum(1.4, (out, sr, rng) => {
    for (const [m, a, t] of [[430, 0.5, 0.9], [812, 0.7, 0.8], [1290, 1, 0.6], [2060, 0.55, 0.4], [2890, 0.35, 0.28], [4100, 0.16, 0.16]]) {
      addMode(out, sr, m * loose(rng, 0.004), a, t * 0.4, t, 0.5, 0);
      addMode(out, sr, m * 1.004 + 1.3, a * 0.5, t * 0.4, t, 0.5, 1);
    }
    burst(out, sr, rng, 0.12, 2400, 0.7, 0.004);
  }),
  /** Large flat gong: a dark wash with no pitch to hold on to. */
  tamtam: { ...drum(4.5, (out, sr, rng) => {
    for (let i = 0; i < 46; i++) {
      const f = 62 * 2 ** (i * 0.112 + rng() * 0.09);
      const t = 6.5 / (1 + (f / 420) ** 0.9);
      addMode(out, sr, f, 0.7 / (1 + (f / 500) ** 1.3), t * 0.6, t, 0.4, rng() * 6.28);
    }
    fadeEdges(out, sr, 0.03, 0);
  }), takes: 1, release: 1.5 },
} satisfies Record<string, Instrument>;

export type InstrumentId = keyof typeof INSTRUMENTS;

/** A zone's name: instrument, sampled pitch, take. */
export type ZoneKey = `${InstrumentId}:${number}:${number}`;

/** The sampled pitch that serves a note. */
export function zonePitch(id: InstrumentId, midi: number): number {
  const inst: Instrument = INSTRUMENTS[id];
  if (!inst.step) return 60;
  const at = inst.lo + Math.round((Math.min(inst.hi, Math.max(inst.lo, midi)) - inst.lo) / inst.step) * inst.step;
  return at;
}

export function renderZone(key: ZoneKey): Zone {
  const [id, midi] = key.split(':') as [InstrumentId, string, string];
  return INSTRUMENTS[id].render(Number(midi), makeRng(hashSeed(key)));
}
