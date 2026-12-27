/** Notes, chords and voice leading. */

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function pitchClass(name: string): number {
  const m = /^([A-G])([#b]?)$/.exec(name);
  if (!m) throw new Error(`Not a note name: ${name}`);
  return (STEPS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12;
}

/** 'C#4' → 61. */
export function note(name: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`Not a note: ${name}`);
  return STEPS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
}

/** Intervals over the root, and which of them the chord can't lose. */
const QUALITIES: Record<string, [number[], number[]]> = {
  '': [[0, 4, 7], [4]],
  m: [[0, 3, 7], [3]],
  '7': [[0, 4, 7, 10], [4, 10]],
  m7: [[0, 3, 7, 10], [3, 10]],
  '^7': [[0, 4, 7, 11], [4, 11]],
  'm^7': [[0, 3, 7, 11], [3, 11]],
  m7b5: [[0, 3, 6, 10], [3, 6, 10]],
  dim: [[0, 3, 6], [3, 6]],
  dim7: [[0, 3, 6, 9], [3, 6, 9]],
  aug: [[0, 4, 8], [4, 8]],
  sus4: [[0, 5, 7], [5]],
  sus2: [[0, 2, 7], [2]],
  '7sus4': [[0, 5, 7, 10], [5, 10]],
  '7b9': [[1, 4, 7, 10], [1, 4, 10]],
  add9: [[0, 2, 4, 7], [2, 4]],
  madd9: [[0, 2, 3, 7], [2, 3]],
  '6': [[0, 4, 7, 9], [4, 9]],
  m6: [[0, 3, 7, 9], [3, 9]],
  '9': [[2, 4, 7, 10], [2, 4, 10]],
  m9: [[2, 3, 7, 10], [2, 3, 10]],
  '^9': [[2, 4, 7, 11], [2, 4, 11]],
  '^7#11': [[4, 6, 7, 11], [4, 6, 11]],
  '5': [[0, 7], [7]],
};

export interface Chord {
  name: string;
  /** Pitch classes above the bass, root first. */
  tones: number[];
  needs: number[];
  root: number;
  bass: number;
  /** The third of a major or dominant chord: doubled only when nothing else fits. */
  leading?: number;
  at: number;
  len: number;
}

/**
 * 'Am | F^7 E7sus4:1 E7:2 | %' → chords with places in beats. A bar's chords
 * share it equally unless they carry a length; % repeats the bar before.
 */
export function progression(text: string, meter: number): Chord[] {
  const out: Chord[] = [];
  let last = '';
  const bars = text.split('|').map((b) => b.trim()).filter(Boolean);
  bars.forEach((raw, bar) => {
    const body = raw === '%' ? last : raw;
    last = body;
    const items = body.split(/\s+/).map((c) => c.split(':'));
    let at = bar * meter;
    for (const [name, len] of items) {
      const [head, slash] = name.split('/');
      const m = /^([A-G][#b]?)(.*)$/.exec(head);
      const quality = m && QUALITIES[m[2]];
      if (!m || !quality) throw new Error(`Unknown chord ${name} in "${raw}"`);
      const root = pitchClass(m[1]);
      const beats = len ? Number(len) : meter / items.length;
      out.push({
        name,
        root,
        tones: quality[0].map((i) => (root + i) % 12),
        needs: quality[1].map((i) => (root + i) % 12),
        bass: slash ? pitchClass(slash) : root,
        leading: ['', '7', '7b9', '9'].includes(m[2]) ? (root + 4) % 12 : undefined,
        at,
        len: beats,
      });
      at += beats;
    }
    if (Math.abs(at - (bar + 1) * meter) > 1e-6) throw new Error(`Bar ${bar + 1} "${raw}" holds ${at - bar * meter} beats, not ${meter}`);
  });
  return out;
}

/** Every spread of `voices` chord tones in the range, lowest first. */
function voicings(chord: Chord, voices: number, lo: number, hi: number): number[][] {
  const pool: number[] = [];
  for (let m = lo; m <= hi; m++) if (chord.tones.includes(m % 12)) pool.push(m);
  const out: number[][] = [];
  const walk = (from: number, got: number[]) => {
    if (got.length === voices) {
      const pcs = got.map((m) => m % 12);
      if (chord.needs.filter((n) => n !== chord.bass).slice(0, voices).every((n) => pcs.includes(n))) out.push([...got]);
      return;
    }
    for (let i = from; i < pool.length; i++) {
      const gap = got.length ? pool[i] - got[got.length - 1] : 0;
      if (gap > 12) break;
      if (got.length && gap < (pool[i] < 55 ? 3 : 1)) continue;
      walk(i + 1, [...got, pool[i]]);
    }
  };
  walk(0, []);
  return out;
}

const perfect = (a: number, b: number) => {
  const i = Math.abs(b - a) % 12;
  return i === 0 || i === 7 ? i : -1;
};

/** Fifths or octaves that move together between two chords. */
export function parallels(a: number[], b: number[]): number {
  let n = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = i + 1; j < a.length; j++) {
      if (a[i] === b[i] || a[j] === b[j]) continue;
      if (Math.sign(b[i] - a[i]) !== Math.sign(b[j] - a[j])) continue;
      const p = perfect(a[i], a[j]);
      if (p >= 0 && p === perfect(b[i], b[j])) n++;
    }
  }
  return n;
}

/** The bass line: each chord's bass note, taken in the octave nearest the one before. */
export function bassLine(chords: Chord[], lo: number, hi: number): number[] {
  let prev = Math.round((lo + hi) / 2);
  return chords.map((c) => {
    let best = -1;
    for (let m = lo; m <= hi; m++) {
      if (m % 12 !== c.bass) continue;
      if (best < 0 || Math.abs(m - prev) < Math.abs(best - prev)) best = m;
    }
    if (best < 0) throw new Error(`No ${c.name} bass between ${lo} and ${hi}`);
    prev = best;
    return best;
  });
}

/**
 * Seat the chords so that every voice moves as little as it can: common tones
 * hold, leaps cost, fifths and octaves never march in step. Shortest path over
 * all the seatings of all the chords.
 */
export function voiceLead(chords: Chord[], voices: number, lo: number, hi: number, bass?: number[]): number[][] {
  const mid = (lo + hi) / 2;
  const layers = chords.map((c) => {
    const all = voicings(c, voices, lo, hi);
    if (!all.length) throw new Error(`No ${voices}-voice seating for ${c.name}`);
    return all;
  });
  const full = (v: number[], i: number) => (bass ? [bass[i], ...v] : v);
  const own = (v: number[], c: Chord) => {
    const centre = Math.abs(v.reduce((a, b) => a + b, 0) / v.length - mid) * 0.35;
    const pcs = v.map((m) => m % 12);
    const doubles = v.length - new Set(pcs).size;
    const thirds = pcs.filter((p) => p === c.leading).length + (bass && c.bass === c.leading ? 1 : 0);
    return centre + doubles * (c.tones.length >= voices ? 2.5 : 0.6) + Math.max(0, thirds - 1) * 5;
  };
  let costs = layers[0].map((v) => own(v, chords[0]));
  const back: number[][] = [];
  for (let i = 1; i < layers.length; i++) {
    const links: number[] = [];
    costs = layers[i].map((v) => {
      let best = Infinity;
      let from = 0;
      layers[i - 1].forEach((u, k) => {
        let c = costs[k];
        if (c >= best) return;
        for (let n = 0; n < voices; n++) {
          const d = Math.abs(v[n] - u[n]);
          c += d + (d > 4 ? (d - 4) * 1.5 : 0);
        }
        if (c >= best) return;
        c += parallels(full(u, i - 1), full(v, i)) * 14;
        if (c < best) {
          best = c;
          from = k;
        }
      });
      links.push(from);
      return best + own(v, chords[i]);
    });
    back.push(links);
  }
  let at = costs.indexOf(Math.min(...costs));
  const out = [layers[layers.length - 1][at]];
  for (let i = back.length - 1; i >= 0; i--) {
    at = back[i][at];
    out.unshift(layers[i][at]);
  }
  return out;
}
