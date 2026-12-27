import { Biquad, hashSeed, makeRng } from './dsp';

/** The rooms the score is played in. */
export type SpaceId = 'parlour' | 'hall' | 'forest' | 'crypt' | 'nave';

interface Space {
  /** Seconds to fall 60 dB: lows, mids, highs. */
  t60: [number, number, number];
  /** Seconds before the room answers. */
  wait: number;
  /** Seconds for the tail to build. */
  bloom: number;
  /** First reflections: how many, over how long. */
  early: [number, number];
}

const SPACES: Record<SpaceId, Space> = {
  parlour: { t60: [0.8, 1, 0.6], wait: 0.008, bloom: 0.015, early: [9, 0.045] },
  hall: { t60: [1.9, 2.4, 1.5], wait: 0.022, bloom: 0.05, early: [10, 0.085] },
  forest: { t60: [1.1, 2.1, 1.5], wait: 0.035, bloom: 0.12, early: [7, 0.16] },
  crypt: { t60: [2.4, 2.8, 1.4], wait: 0.03, bloom: 0.08, early: [8, 0.12] },
  nave: { t60: [3.1, 3.8, 1.9], wait: 0.04, bloom: 0.14, early: [9, 0.17] },
};

/** A stereo impulse for a ConvolverNode, scaled to unit energy. */
export function renderImpulse(space: SpaceId, sampleRate: number): Float32Array<ArrayBuffer>[] {
  const s = SPACES[space];
  const length = Math.floor((s.wait + Math.max(...s.t60) * 0.62) * sampleRate);
  const start = Math.floor(s.wait * sampleRate);
  const out = [0, 1].map((side) => {
    const rng = makeRng(hashSeed(`${space}${side}`));
    const ch = new Float32Array(length);
    // Three bands of noise, each dying at its own speed. The lows start thinner so the tail never clouds the bass.
    const bands: Array<[Biquad[], number, number]> = [
      [[new Biquad('lp', sampleRate, 320), new Biquad('hp', sampleRate, 130)], s.t60[0], 0.55],
      [[new Biquad('hp', sampleRate, 320), new Biquad('lp', sampleRate, 2400)], s.t60[1], 1],
      [[new Biquad('hp', sampleRate, 2400), new Biquad('lp', sampleRate, 10500)], s.t60[2], 0.6],
    ];
    for (const [filters, t60, level] of bands) {
      const fall = 0.001 ** (1 / (t60 * sampleRate));
      let env = level;
      for (let i = start; i < length; i++) {
        const rise = Math.min(1, (i - start) / sampleRate / s.bloom);
        let x = rng() * 2 - 1;
        for (const f of filters) x = f.run(x);
        ch[i] += x * env * rise;
        env *= fall;
      }
    }
    for (let r = 0; r < s.early[0]; r++) {
      const t = s.wait * 0.6 + s.early[1] * ((r + rng()) / s.early[0]) ** 1.3;
      const at = Math.floor(t * sampleRate);
      const level = 0.75 * (rng() < 0.5 ? -1 : 1) * (1 - (0.7 * r) / s.early[0]);
      // Each reflection is a short smooth bump: walls are never perfectly flat.
      for (let i = 0; i < 24 && at + i < length; i++) ch[at + i] += level * Math.sin((Math.PI * i) / 24) * (i < 12 ? 1 : -0.5);
    }
    const tail = Math.floor(length * 0.3);
    for (let i = 0; i < tail; i++) ch[length - 1 - i] *= Math.sin((Math.PI * i) / (2 * tail)) ** 2;
    return ch;
  });
  let energy = 0;
  for (const ch of out) for (const v of ch) energy += v * v;
  const k = 1 / Math.sqrt(energy / 2);
  for (const ch of out) for (let i = 0; i < ch.length; i++) ch[i] *= k;
  return out;
}
