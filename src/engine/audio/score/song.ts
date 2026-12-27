import { cents, db, hashSeed, makeRng, spread } from '../synth/dsp';
import { INSTRUMENTS, zonePitch, type Instrument, type InstrumentId, type ZoneKey } from '../synth/instruments';
import type { SpaceId } from '../synth/reverb';
import { bassLine, note, progression, voiceLead, type Chord } from './theory';

/** One buffer voice, ready for the clock. Times in seconds from the top of the track. */
export interface Voice {
  t: number;
  len: number;
  zone: ZoneKey;
  rate: number;
  gain: number;
  /** Low-pass cutoff in Hz, 0 for none. */
  cutoff: number;
  bloom: number;
  attack: number;
  release: number;
  /** Swells to its middle and falls back, like a bow or a breath. */
  swell: boolean;
  /** Pitch it slides in from, as a playback rate, and for how long. */
  slide?: [number, number];
  strip: number;
  /** 0 plays always; 1 and 2 join as a boss fight turns. */
  layer: number;
}

export interface Track {
  length: number;
  /** Places a listener can be dropped into: section starts. */
  cues: number[];
  space: SpaceId;
  strips: Array<{ pan: number; wet: number }>;
  /** In time order. */
  voices: Voice[];
}

export interface Note {
  at: number;
  len: number;
  midi: number;
  vel: number;
  slide?: number;
}

interface PartOptions {
  /** Level in dB against the other parts. */
  db: number;
  pan?: number;
  /** Share sent to the room, 0..1. */
  wet?: number;
  /** Fan the notes out by pitch around `pan`, as sitting at a keyboard does. */
  fan?: number;
  layer?: 0 | 1 | 2;
  /** Seconds of loose timing. */
  loose?: number;
  /** Long notes swell. On for bows, voices and horns. */
  swell?: boolean;
  attack?: number;
  release?: number;
  /** Colour: scales the instrument's low-pass. */
  bright?: number;
}

interface SongOptions {
  bpm: number;
  meter: number;
  space: SpaceId;
  /** dB, set from the rendered loudness so that all tracks sit together. */
  trim: number;
  /** Bars where playback may start. */
  cues: number[];
  /** Lean back at the end of every phrase: bars per phrase, share of tempo lost. */
  breathe?: [number, number];
}

const HELD = new Set<InstrumentId>(['strings', 'basses', 'tremolo', 'cello', 'violin', 'voice', 'choir', 'horn', 'reed', 'flute', 'organ']);
const SWELLS = new Set<InstrumentId>(['strings', 'cello', 'violin', 'voice', 'choir', 'horn', 'flute']);

export interface Harmony {
  chords: Chord[];
  beats: number;
}

export class Part {
  readonly notes: Note[] = [];
  readonly inst: InstrumentId;
  readonly o: PartOptions;
  private readonly meter: number;

  constructor(inst: InstrumentId, meter: number, o: PartOptions) {
    this.inst = inst;
    this.meter = meter;
    this.o = o;
  }

  /**
   * A melody. 'A4:2 C5:1 | B4:3 | -:3 |': pitch and beats, '-' rests, a missing
   * length repeats the last one, '_' holds the note before, '~' slides in from it, '!' leans on it.
   * Phrases (from rest to rest) rise and fall on their own.
   */
  line(bar: number, text: string, o: { vel?: number; shift?: number; hold?: number } = {}): this {
    const vel = o.vel ?? 0.6;
    const phrase: Note[] = [];
    let at = bar * this.meter;
    let len = 1;
    const close = () => {
      if (!phrase.length) return;
      const top = Math.max(...phrase.map((n) => n.midi));
      const low = Math.min(...phrase.map((n) => n.midi));
      const start = phrase[0].at;
      const span = phrase[phrase.length - 1].at + phrase[phrase.length - 1].len - start;
      for (const n of phrase) {
        const x = (n.at + n.len * 0.4 - start) / span;
        const arch = 0.84 + 0.2 * Math.sin(Math.PI * x ** 0.85);
        const height = top > low ? ((n.midi - low) / (top - low) - 0.5) * 0.12 : 0;
        n.vel = Math.min(1, n.vel * (arch + height));
        this.notes.push(n);
      }
      phrase.length = 0;
    };
    text.split('|').forEach((raw, i) => {
      const body = raw.trim();
      if (!body) return;
      const from = at;
      for (const token of body.split(/\s+/)) {
        const m = /^(-|_|[A-G][#b]?\d)([~!]*)(?::([\d.]+))?$/.exec(token);
        if (!m) throw new Error(`Can't read "${token}"`);
        if (m[3]) len = Number(m[3]);
        if (m[1] === '-') close();
        else if (m[1] === '_') phrase[phrase.length - 1].len += len;
        else {
          const midi = note(m[1]) + (o.shift ?? 0);
          const prev = phrase[phrase.length - 1];
          phrase.push({ at, len: len * (o.hold ?? 1), midi, vel: vel * (m[2].includes('!') ? 1.15 : 1), slide: m[2].includes('~') && prev ? prev.midi : undefined });
        }
        at += len;
      }
      if (Math.abs(at - from - this.meter) > 1e-6) throw new Error(`Bar ${bar + i + 1} "${body}" holds ${at - from} beats, not ${this.meter}`);
    });
    close();
    return this;
  }

  /** Chords in held, voice-led parts. A voice that keeps its note keeps sounding. */
  pad(bar: number, h: Harmony, o: { voices?: number; lo: string; hi: string; vel?: number; bass?: string; again?: boolean }): this {
    const from = bar * this.meter;
    const low = o.bass ? bassLine(h.chords, note(o.bass), note(o.bass) + 14) : undefined;
    const seats = voiceLead(h.chords, o.voices ?? 3, note(o.lo), note(o.hi), low);
    const rows = low ? seats.map((s, i) => [low[i], ...s]) : seats;
    for (let v = 0; v < rows[0].length; v++) {
      let open: Note | null = null;
      h.chords.forEach((c, i) => {
        const midi = rows[i][v];
        if (open && !o.again && open.midi === midi && open.len < 12) open.len += c.len;
        else this.notes.push((open = { at: from + c.at, len: c.len, midi, vel: o.vel ?? 0.5 }));
      });
    }
    return this;
  }

  /**
   * A figure over the chords. Tokens index the seated chord from the bass up
   * ('0' is the bass, '1+3' strikes two, '.' waits), one per `unit` beats, and
   * start over with every chord, or run on across them when `run` is set.
   * Capital 'X' after a token accents it.
   */
  figure(bar: number, h: Harmony, pattern: string, o: { unit: number; lo: string; hi: string; voices?: number; bass?: string; vel?: number; ring?: boolean | number; run?: boolean }): this {
    const from = bar * this.meter;
    const low = o.bass ? bassLine(h.chords, note(o.bass), note(o.bass) + 14) : undefined;
    const seats = voiceLead(h.chords, o.voices ?? 4, note(o.lo), note(o.hi), low);
    const steps = pattern.trim().split(/\s+/);
    const vel = o.vel ?? 0.5;
    h.chords.forEach((c, i) => {
      const tones = low ? [low[i], ...seats[i]] : seats[i];
      const count = Math.round(c.len / o.unit);
      const first = o.run ? Math.round(c.at / o.unit) : 0;
      for (let n = 0; n < count; n++) {
        const step = steps[(first + n) % steps.length];
        if (step === '.') continue;
        const accent = step.endsWith('X');
        const at = c.at + n * o.unit;
        const strong = at % this.meter === 0 ? 1.12 : at % 1 === 0 ? 1 : 0.88;
        for (const t of step.replace('X', '').split('+')) {
          const midi = tones[Math.min(tones.length - 1, Number(t))];
          const len = o.ring === true ? c.len - n * o.unit : o.unit * (typeof o.ring === 'number' ? o.ring : 0.95);
          this.notes.push({ at: from + at, len, midi, vel: vel * strong * (accent ? 1.25 : 1) });
        }
      }
    });
    return this;
  }

  /**
   * The bass on its own: 'r' the written bass, '5' the fifth over it, '8' its
   * octave, '-' silence, each with a length: 'r:1.5 r:.5 5:2'. Repeats to fill the chord.
   */
  bass(bar: number, h: Harmony, pattern: string, o: { lo: string; vel?: number; hold?: number }): this {
    const from = bar * this.meter;
    const roots = bassLine(h.chords, note(o.lo), note(o.lo) + 13);
    const steps = pattern.trim().split(/\s+/).map((s) => s.split(':'));
    h.chords.forEach((c, i) => {
      let at = 0;
      for (let n = 0; at < c.len - 1e-6; n++) {
        const [what, len] = steps[n % steps.length];
        const beats = Math.min(Number(len), c.len - at);
        const fifth = (roots[i] + 7) % 12;
        const up = what === '8' ? 12 : what === '5' ? (c.tones.includes(fifth) ? 7 : 12) : 0;
        if (what !== '-') this.notes.push({ at: from + c.at + at, len: beats * (o.hold ?? 0.95), midi: roots[i] + up, vel: (o.vel ?? 0.6) * (at === 0 ? 1.08 : 0.92) });
        at += beats;
      }
    });
    return this;
  }

  /** Drum strokes on an even grid: X hard, x firm, o soft, , ghost, . rest. The pattern fills one bar; '|' adds bars. */
  hits(bar: number, bars: number, pattern: string, vel = 1): this {
    const loud: Record<string, number> = { X: 0.95, x: 0.72, o: 0.5, ',': 0.3 };
    const grid = pattern.split('|').map((b) => b.replace(/\s/g, ''));
    for (let b = 0; b < bars; b++) {
      const row = grid[b % grid.length];
      for (let i = 0; i < row.length; i++) {
        if (row[i] === '.') continue;
        if (!loud[row[i]]) throw new Error(`Can't play "${row[i]}"`);
        this.notes.push({ at: (bar + b + i / row.length) * this.meter, len: 1, midi: 60, vel: loud[row[i]] * vel });
      }
    }
    return this;
  }

  /** Repeat bars already written, elsewhere. */
  again(from: number, bars: number, to: number, o: { vel?: number; shift?: number } = {}): this {
    const a = from * this.meter;
    const z = a + bars * this.meter;
    for (const n of this.notes.filter((x) => x.at >= a - 1e-6 && x.at < z - 1e-6)) {
      const up = o.shift ?? 0;
      this.notes.push({ ...n, at: n.at + (to - from) * this.meter, vel: Math.min(1, n.vel * (o.vel ?? 1)), midi: n.midi + up, slide: n.slide === undefined ? undefined : n.slide + up });
    }
    return this;
  }
}

export class Song {
  readonly parts: Part[] = [];
  readonly o: SongOptions;

  constructor(o: SongOptions) {
    this.o = o;
  }

  part(inst: InstrumentId, o: PartOptions): Part {
    const p = new Part(inst, this.o.meter, o);
    this.parts.push(p);
    return p;
  }

  harmony(text: string): Harmony {
    const chords = progression(text, this.o.meter);
    const last = chords[chords.length - 1];
    return { chords, beats: last.at + last.len };
  }

  /** Beats to seconds, with the breath at the end of each phrase. */
  private clock(): (beat: number) => number {
    const beatS = 60 / this.o.bpm;
    if (!this.o.breathe) return (b) => b * beatS;
    const [bars, loss] = this.o.breathe;
    const phrase = bars * this.o.meter;
    // The last fifth of a phrase stretches along a half sine, so tempo leaves and returns smoothly.
    const from = phrase * 0.8;
    const width = phrase - from;
    const extra = (x: number) => (x <= from ? 0 : loss * ((x - from) / 2 - (width / (4 * Math.PI)) * Math.sin((2 * Math.PI * (x - from)) / width)));
    return (b) => {
      const n = Math.floor(b / phrase + 1e-9);
      return (b + n * extra(phrase) + extra(b - n * phrase)) * beatS;
    };
  }

  compile(id: string, bars: number): Track {
    const rng = makeRng(hashSeed(id));
    const clock = this.clock();
    const length = clock(bars * this.o.meter);
    const voices: Voice[] = [];
    const strips: Track['strips'] = [];
    const master = db(this.o.trim);
    for (const part of this.parts) {
      const inst: Instrument = INSTRUMENTS[part.inst];
      const { o } = part;
      const held = HELD.has(part.inst);
      const base = strips.length;
      const fan = o.fan ?? 0;
      for (const side of fan ? [-1, 0, 1] : [0]) strips.push({ pan: (o.pan ?? 0) + side * fan, wet: o.wet ?? 0.3 });
      const pitches = part.notes.map((n) => n.midi);
      const low = Math.min(...pitches);
      const wide = Math.max(1, Math.max(...pitches) - low);
      const takes = new Map<number, number>();
      const loose = o.loose ?? (inst.step === 0 ? 0.005 : 0.011);
      const notes = [...part.notes].sort((a, b) => a.at - b.at || a.midi - b.midi);
      let together = 0;
      notes.forEach((n, i) => {
        if (n.at >= bars * this.o.meter) throw new Error(`${id}: a ${part.inst} note starts after the end, at beat ${n.at}`);
        // Fingers don't land at once: a chord rolls a few milliseconds upward.
        together = i > 0 && Math.abs(notes[i - 1].at - n.at) < 1e-6 ? together + 1 : 0;
        const roll = inst.step > 0 && !held ? together * 0.011 : 0;
        const from = clock(n.at);
        const pitch = zonePitch(part.inst, n.midi);
        const take = takes.get(pitch) ?? 0;
        takes.set(pitch, (take + 1) % inst.takes);
        const vel = Math.min(1, Math.max(0.05, n.vel * (1 + spread(rng) * 0.06)));
        const tune = inst.step === 0 ? cents(spread(rng) * 18) : 2 ** ((n.midi - pitch) / 12) * cents(spread(rng) * 2);
        const len = clock(n.at + n.len) - from;
        const f = 440 * 2 ** ((n.midi - 69) / 12);
        const cutoff = inst.tone ? Math.max(inst.step === 0 ? 0 : f * 2, inst.tone.cutoff * (o.bright ?? 1) * 2 ** (-inst.tone.octaves * (1 - vel))) : 0;
        voices.push({
          t: Math.max(0, from + roll + (n.at > 0 ? spread(rng) * loose : 0)),
          len,
          zone: `${part.inst}:${pitch}:${take}`,
          rate: tune,
          gain: db(o.db) * vel ** 1.3 * master,
          cutoff: cutoff >= 9000 ? 0 : cutoff,
          bloom: inst.tone?.bloom ?? 0,
          attack: Math.min(o.attack ?? inst.attack, len * 0.6),
          release: o.release ?? inst.release,
          swell: (o.swell ?? SWELLS.has(part.inst)) && len > 1.1,
          slide: n.slide === undefined ? undefined : [2 ** ((n.slide - pitch) / 12), 0.085],
          strip: base + (fan ? Math.min(2, Math.floor(((n.midi - low) / wide) * 3)) : 0),
          layer: o.layer ?? 0,
        });
      });
    }
    voices.sort((a, b) => a.t - b.t);
    return { length, cues: this.o.cues.map((b) => clock(b * this.o.meter)), space: this.o.space, strips, voices };
  }
}
