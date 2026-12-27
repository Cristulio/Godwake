/**
 * Regular fights. They are heard hundreds of times, so: no bright tune to get
 * stuck, a tread instead of a backbeat, a breakdown in every form, and several
 * places to come in. Leads fall and hang; they never climb a scale and never lilt.
 *
 * The engine is a low felt piano. Computed short bows were tried: they sound like a synth.
 */
import { Song, type Track } from './song';

const THREE_THREE_TWO = 'r:.5 r:.5 -:.5 8:.5 r:.5 -:.5 r:.5 r:.5';

/** The everyday fight. D minor, a heavy walk, a cello that expects the worst. */
export function combat(): Track {
  const s = new Song({ bpm: 100, meter: 4, space: 'nave', trim: -1.1, cues: [0, 20, 36], breathe: [4, 0.05] });
  const intro = s.harmony('Dm | % | % | %');
  const a = s.harmony('Dm | Dm/C | Bb^7 | Gm7 | Dm/F | Gm7:2 A7sus4:2 | Dm:2 A/C#:2 | Am7/C:2 Bb:2');
  const b = s.harmony('Gm | Gm | Dm/F | Dm | Eb | Eb/Bb | A7sus4 | A7');
  const c = s.harmony('Dm | Dm | Bb^7 | Bb^7 | Gm7 | Gm7 | A7sus4 | A7');
  const lead = 'D4:1 C4:.5 Bb3:.5 A3:1.5 Bb3:.5 | A3:1 G3:1 A3:1 -:1 | A3:1 D4:1 F4:1 E4:1 | D4:1.5 C4:.5 A3:1 -:1 | D4:1 C4:.5 Bb3:.5 A3:1 G3:.5 F3:.5 | G3:1 A3:1.5 -:1.5 | D4:1 F4:1 E4:1 A4:1 | _:1 G4:1 D4:1.5 -:.5';
  const fall = 'A4:4 | F4:3 -:1 | D5:3 A4:1 | Bb4:3 -:1 | A4:2 F4:2 | Bb4:2 A4:2 | D5:2 C#5:2 | C5:2 Bb4:1.5 -:.5';

  const engine = s.part('piano', { db: -3, pan: -0.1, wet: 0.3, release: 0.16, bright: 0.6, sway: 0.1, loose: 0.014 });
  const run = { lo: 'G1', vel: 0.6 };
  engine.bass(0, intro, THREE_THREE_TWO, { ...run, vel: 0.5 }).bass(4, a, THREE_THREE_TWO, run).bass(12, a, THREE_THREE_TWO, run).bass(20, b, THREE_THREE_TWO, run).bass(28, c, 'r:1.5 r:1.5 5:1', { ...run, vel: 0.5, hold: 1.5 }).bass(36, a, THREE_THREE_TWO, { ...run, vel: 0.68 }).bass(44, a, THREE_THREE_TWO, { ...run, vel: 0.7 });
  const drops = s.part('piano', { db: -6, pan: 0.22, fan: 0.16, wet: 0.52 });
  const high = { unit: 0.5, lo: 'D4', hi: 'F5', voices: 3, ring: 3 } as const;
  drops.figure(12, a, '. . 2 . . 1 . 0', { ...high, vel: 0.42 }).figure(20, b, '. 2 . 1 . 2 . 0', { ...high, vel: 0.46 }).figure(28, c, '. . . . 2 . . .', { ...high, vel: 0.44 }).figure(36, a, '. 2 . 1 . 2 . 0', { ...high, vel: 0.5 }).figure(44, a, '. 2 1 0 . 2 1 0', { ...high, vel: 0.52 });
  const hand = s.part('piano', { db: 0, pan: 0.08, wet: 0.48 });
  hand.line(4, lead, { vel: 0.6, shift: 12 });

  const cello = s.part('cello', { db: 0, pan: 0.05, wet: 0.5 });
  cello.line(12, lead, { vel: 0.6, shift: -12 });
  cello.line(28, 'D3:4 | _:3 -:1 | F3:4 | _:3 -:1 | D3:4 | Bb2:3 -:1 | E3:4 | C#3:3 -:1', { vel: 0.5 });
  cello.line(36, lead, { vel: 0.7 }).line(44, lead, { vel: 0.7, shift: -12 });
  const voice = s.part('voice', { db: 0, pan: -0.06, wet: 0.66 });
  voice.line(12, fall, { vel: 0.54 });
  voice.line(28, 'A4:3 -:1 | -:4 | F4:3 E4:1 | D4:3 -:1 | G4:4 | F4:2 D4:1.5 -:.5 | E4:4 | -:4', { vel: 0.54 });
  voice.line(44, fall, { vel: 0.66 });
  const violin = s.part('violin', { db: -3, pan: 0.18, wet: 0.54 });
  violin.line(20, 'Bb4:3 A4:1 | G4:3 -:1 | A4:3 F4:1 | D4:3 -:1 | Bb4:3 G4:1 | Eb5:3 -:1 | D5:4 | C#5:3 -:1', { vel: 0.6 });

  const choir = s.part('choir', { db: -7, wet: 0.6 });
  const seat = { lo: 'D3', hi: 'A4' } as const;
  choir.pad(0, intro, { ...seat, vel: 0.36 }).pad(4, a, { ...seat, vel: 0.36 }).pad(12, a, { ...seat, vel: 0.46 }).pad(20, b, { ...seat, vel: 0.56 }).pad(28, c, { ...seat, vel: 0.42 }).pad(36, a, { ...seat, vel: 0.52 }).pad(44, a, { lo: 'D3', hi: 'D5', voices: 4, vel: 0.6 });
  const low = s.part('basses', { db: -9, wet: 0.16 });
  low.bass(12, a, 'r:4', { lo: 'D1', vel: 0.52 }).bass(20, b, 'r:4', { lo: 'D1', vel: 0.6 }).bass(28, c, 'r:4', { lo: 'D1', vel: 0.5 }).bass(36, a, 'r:4', { lo: 'D1', vel: 0.58 }).bass(44, a, 'r:4', { lo: 'D1', vel: 0.62 });
  const bell = s.part('bell', { db: -5, pan: -0.32, wet: 0.72 });
  for (const bar of [0, 12, 20, 28, 36, 44]) bell.line(bar, 'D3:4', { vel: 0.42 });

  const taiko = s.part('taiko', { db: -9, wet: 0.28 });
  const tread = 'X.......x.......|X.......x.......|X.......x.......|X.......x...o.x.';
  taiko.hits(0, 28, tread).hits(36, 16, 'X.......x.....o.|X.....o.x.......|X.......x.....o.|X.......x.o.x.x.');
  s.part('gran', { db: -9, wet: 0.36 }).hits(28, 8, 'x...............|........o.......');
  s.part('frame', { db: -13, pan: 0.3, wet: 0.3 }).hits(20, 8, '...,..,...,...,.').hits(36, 16, '..o,..,...o..,.');
  return s.compile('combat_theme', 52);
}

/** Something is following you. G minor, plucked and hollow, long looks over the shoulder. */
export function prowl(): Track {
  const s = new Song({ bpm: 112, meter: 4, space: 'crypt', trim: 0.1, cues: [0, 20, 28], breathe: [4, 0.05] });
  const intro = s.harmony('Gm | % | % | %');
  const a = s.harmony('Gm | Gm/F | Bb | Cm7 | Dm7 | Eb^7 | F7/A | Gm');
  const b = s.harmony('Gm | Ab^7/G | Gm | Cm6/G | Eb^7 | Ab^7 | D7sus4 | D7');
  const c = s.harmony('Gm | Gm | Eb^7 | Eb^7 | Cm7 | Cm7 | D7sus4 | D7');
  const lead = 'G3:1.5 D4:.5 C4:1 Bb3:1 | C4:1 D4:1 G3:1.5 -:.5 | Bb3:1 D4:1 C4:1 F4:1 | Eb4:1 D4:1 C4:1.5 -:.5 | D4:1 F4:1 Eb4:1 C4:1 | Eb4:1 D4:1 C4:1 Bb3:1 | C4:1 Bb3:1 A3:1.5 -:.5 | G3:2 D4:1 G3:1';

  const creep = 'r:.5 r:.5 -:.5 r:.5 -:.5 5:.5 r:.5 -:.5';
  const pizz = s.part('pizz', { db: -1, pan: -0.08, wet: 0.22 });
  const run = { lo: 'D2', vel: 0.6 };
  pizz.bass(0, intro, creep, { ...run, vel: 0.5 }).bass(4, a, creep, run).bass(12, a, creep, run).bass(20, b, creep, { ...run, vel: 0.54 }).bass(36, a, creep, { ...run, vel: 0.68 });
  const keys = s.part('piano', { db: -6, pan: -0.2, wet: 0.3, release: 0.1, bright: 0.7 });
  keys.bass(12, a, creep, { lo: 'G1', vel: 0.56, hold: 0.6 }).bass(36, a, creep, { lo: 'G1', vel: 0.62, hold: 0.6 });
  keys.bass(28, c, 'r:3 5:1', { lo: 'G1', vel: 0.5, hold: 2 });
  const drops = s.part('piano', { db: -8, pan: 0.26, wet: 0.5 });
  const cross = { unit: 0.5, lo: 'G3', hi: 'A4', voices: 3 } as const;
  drops.figure(12, a, '. 1 . . 2 . 0 .', { ...cross, vel: 0.46 }).figure(20, b, '. 1 . 2 . 1 . 0', { ...cross, vel: 0.44 }).figure(36, a, '0 1 . 2 . 1 0 .', { ...cross, vel: 0.54 });

  const cello = s.part('cello', { db: 0.5, pan: 0.08, wet: 0.44 });
  cello.line(4, lead, { vel: 0.6 }).line(12, lead, { vel: 0.68 }).line(36, lead, { vel: 0.72 });
  const violin = s.part('violin', { db: -1, pan: 0.22, wet: 0.58 });
  violin.line(20, 'D5:3 -:1 | Eb5:3 C5:1 | D5:3 -:1 | -:4 | G5:3 -:1 | Eb5:3 C5:1 | G4:2 A4:2 | F#4:3 -:1', { vel: 0.5 });
  violin.line(36, '-:4 | -:4 | F4:4 | G4:3 -:1 | A4:4 | G4:3 -:1 | Eb5:2 C5:2 | D5:3 -:1', { vel: 0.5 });
  const flute = s.part('flute', { db: -3, pan: -0.24, wet: 0.6 });
  flute.line(28, 'G4:2 Bb4:2 | A4:2 D5:1.5 -:.5 | -:4 | C5:1 G4:3 | -:4 | Eb5:2 C5:2 | A4:4 | -:4', { vel: 0.46 });
  const shake = s.part('tremolo', { db: -14, wet: 0.4 });
  shake.pad(20, b, { lo: 'G3', hi: 'D5', vel: 0.44 }).pad(36, a, { lo: 'G3', hi: 'D5', vel: 0.44 });
  const low = s.part('basses', { db: -12.5, wet: 0.14 });
  low.bass(20, b, 'r:4', { lo: 'D1', vel: 0.54 }).bass(28, c, 'r:4', { lo: 'D1', vel: 0.5 });

  const frame = s.part('frame', { db: -7, pan: 0.1, wet: 0.24 });
  frame.hits(0, 28, 'x..o..x.,.x..,o.|x..o..x.,.x.,.,.').hits(36, 8, 'x..o..x.o.x..,o.|x..o..x.o.x.o.x.');
  s.part('gran', { db: -10, wet: 0.3 }).hits(4, 40, 'x...............|................');
  s.part('stick', { db: -19, pan: -0.34, wet: 0.36 }).hits(12, 8, '......o.......,.').hits(28, 16, '......o.......,.');
  return s.compile('combat_prowl', 44);
}

/** The body is tired and the arm still lifts. C minor, a tread under one voice. */
export function rally(): Track {
  const s = new Song({ bpm: 124, meter: 4, space: 'hall', trim: -1.2, cues: [0, 20, 28], breathe: [4, 0.04] });
  const intro = s.harmony('Cm | Cm | Ab | G');
  const a = s.harmony('Cm | Cm/Bb | Ab^7 | G7 | Cm/Eb | Fm7 | Db^7 | G7');
  const b = s.harmony('Ab^7 | Bb | Gm7 | Cm | Ab^7 | Bb | G7sus4 | G7');
  const c = s.harmony('Cm:2 G/B:2 | Gm7/Bb:2 Am7b5:2 | Ab^7 | Fm7 | Cm:2 G/B:2 | Gm7/Bb:2 Am7b5:2 | Ab^7 | G7sus4:2 G7:2');
  const lead = 'G4:2 Eb4:1 D4:1 | C4:2 G4:1.5 -:.5 | C5:2 Bb4:1 G4:1 | G4:3 -:1 | Eb5:2 D5:1 C5:1 | Ab4:1 C5:1 F4:1.5 -:.5 | F4:2 Ab4:2 | G4:2 B3:1.5 -:.5';

  const tread = s.part('piano', { db: -3, pan: -0.1, wet: 0.28, release: 0.16, bright: 0.6, sway: 0.1, loose: 0.014 });
  const run = { lo: 'G1', vel: 0.6, hold: 0.9 };
  tread.bass(0, intro, 'r:1', run).bass(4, a, 'r:1', run).bass(12, a, 'r:.5 r:.5 r:.5 5:.5', run).bass(20, b, 'r:.5 r:.5 r:.5 5:.5', run).bass(36, a, 'r:.5 r:.5 r:.5 5:.5', { ...run, vel: 0.7 });
  const upper = s.part('guitar', { db: -7, pan: 0.22, wet: 0.4, sway: 0.1 });
  const cross = { unit: 0.5, lo: 'Eb3', hi: 'G4', voices: 3 } as const;
  upper.figure(4, a, '0 1 2 1 0 1 2 1', { ...cross, vel: 0.44 }).figure(12, a, '0 1 2 1 0 1 2 1', { ...cross, vel: 0.52 }).figure(20, b, '2 1 0 1 2 1 0 1', { ...cross, vel: 0.54 }).figure(36, a, '0 1 2 1 0 1 2 1', { ...cross, vel: 0.6 });

  const voice = s.part('voice', { db: 1, pan: 0.04, wet: 0.62 });
  voice.line(12, lead, { vel: 0.62 });
  voice.line(20, 'C5:3 Eb5~:1 | D5:2 Bb4:1.5 -:.5 | Bb4:2 F4:2 | G4:3 -:1 | C5:2 Eb5:2 | F5:3 D5:1 | C5:4 | B4:3 -:1', { vel: 0.64 });
  voice.line(36, lead, { vel: 0.7 });
  const cello = s.part('cello', { db: -0.5, pan: -0.06, wet: 0.44 });
  cello.line(4, lead, { vel: 0.64, shift: -12 });
  cello.line(28, 'C3:1 Eb3:1 D3:1 G3:1 | _:1 F3:1 C3:1.5 -:.5 | Eb3:3 C3:1 | Ab3:3 -:1 | C3:1 Eb3:1 D3:1 G3:1 | _:1 F3:1 C3:1.5 -:.5 | Eb3:2 G3:2 | F3:2 D3:1.5 -:.5', { vel: 0.62 });
  cello.line(36, lead, { vel: 0.72, shift: -12 });
  const piano = s.part('piano', { db: -5, pan: 0.18, fan: 0.12, wet: 0.36 });
  piano.figure(28, c, '. 2 1 2 . 2 1 0', { unit: 0.5, lo: 'F4', hi: 'F5', voices: 3, ring: 2, vel: 0.42 });
  const strings = s.part('strings', { db: -12, wet: 0.4 });
  strings.pad(12, a, { lo: 'Eb3', hi: 'C5', vel: 0.48 }).pad(20, b, { lo: 'Eb3', hi: 'D5', voices: 4, vel: 0.6 }).pad(28, c, { lo: 'Eb3', hi: 'C5', vel: 0.44 }).pad(36, a, { lo: 'Eb3', hi: 'D5', voices: 4, vel: 0.6 });
  const low = s.part('basses', { db: -11.5, wet: 0.1 });
  low.bass(20, b, 'r:4', { lo: 'F1', vel: 0.6 }).bass(28, c, 'r:2', { lo: 'F1', vel: 0.5 }).bass(36, a, 'r:4', { lo: 'F1', vel: 0.64 });

  const taiko = s.part('taiko', { db: -9, wet: 0.22 });
  taiko.hits(0, 28, 'X...o...x...o...|X...o...x...o.x.').hits(36, 8, 'X..oo...x..oo.o.|X..oo...x.o.x.x.');
  s.part('gran', { db: -9, wet: 0.3 }).hits(28, 8, 'x.......o.......');
  s.part('snare', { db: -18, pan: 0.16, wet: 0.34 }).hits(20, 8, '....,..,o...,.,,').hits(36, 8, '....o..,o...o.,,');
  return s.compile('combat_rally', 44);
}

/** The dead marshal still drills his men. B minor, field drum and iron. */
export function march(): Track {
  const s = new Song({ bpm: 102, meter: 4, space: 'hall', trim: 0.3, cues: [0, 20, 28], breathe: [4, 0.03] });
  const intro = s.harmony('Bm | % | % | %');
  const a = s.harmony('Bm | Bm/A | G^7 | G^7 | Em7 | Em7 | F#7sus4 | F#7');
  const b = s.harmony('G | D/F# | Em7 | Bm/D | C^7 | Em/B | F#7sus4 | F#7');
  const c = s.harmony('Bm:2 F#/A#:2 | F#m7/A:2 G#m7b5:2 | G^7 | Em7 | Bm:2 F#/A#:2 | F#m7/A:2 G#m7b5:2 | G^7 | F#7sus4:2 F#7:2');
  const lead = 'F#4:2 D4:1 B3:1 | C#4:2 A3:1.5 -:.5 | D4:2 B3:1 G3:1 | B3:3 -:1 | G4:2 E4:1 D4:1 | B3:2 E4:1.5 -:.5 | F#4:2 B3:2 | A#3:3 -:1';

  const low1 = s.part('piano', { db: -3, pan: -0.12, wet: 0.28, release: 0.16, bright: 0.6, sway: 0.1, loose: 0.014 });
  const run = { lo: 'G1', vel: 0.6 };
  const boots = 'r:.5 -:.5 r:.5 r:.5 5:.5 -:.5 r:.5 r:.5';
  low1.bass(0, intro, boots, { ...run, vel: 0.46 }).bass(4, a, boots, run).bass(12, a, boots, run).bass(20, b, boots, run).bass(36, a, boots, { ...run, vel: 0.7 });
  const upper = s.part('pizz', { db: -7, pan: 0.24, wet: 0.36, sway: 0.1 });
  upper.figure(12, a, '. . 2 1 . . 2 0', { unit: 0.5, lo: 'D3', hi: 'F#4', voices: 3, vel: 0.5 }).figure(36, a, '0 . 2 1 0 . 2 1', { unit: 0.5, lo: 'D3', hi: 'F#4', voices: 3, vel: 0.6 });

  const cello = s.part('cello', { db: 0.5, pan: 0.04, wet: 0.42 });
  cello.line(4, lead, { vel: 0.64 }).line(12, lead, { vel: 0.68 }).line(36, lead, { vel: 0.74 });
  const violin = s.part('violin', { db: -1, pan: 0.2, wet: 0.5 });
  violin.line(12, 'B4:4 | A4:3 -:1 | F#4:4 | D5:3 -:1 | B4:4 | G4:3 -:1 | B4:2 E5:2 | C#5:3 -:1', { vel: 0.48 });
  violin.line(36, lead, { vel: 0.62, shift: 12 });
  const horn = s.part('horn', { db: -5, pan: -0.16, wet: 0.58 });
  horn.line(20, 'D4:3 B3:1 | A3:3 -:1 | G3:2 B3:2 | F#3:3 -:1 | G3:2 E4:2 | B3:3 -:1 | B3:4 | A#3:3 -:1', { vel: 0.56 });
  const piano = s.part('piano', { db: -2, pan: 0.12, wet: 0.4 });
  piano.line(28, 'B4:1 D5:1 C#5:1 F#5:1 | _:1 E5:1 B4:1.5 -:.5 | -:4 | -:4 | B4:1 D5:1 C#5:1 F#5:1 | _:1 E5:1 B4:1.5 -:.5 | -:1 D5:1 B4:2 | C#5:2 A#4:1.5 -:.5', { vel: 0.5 });
  const strings = s.part('strings', { db: -11, wet: 0.4 });
  strings.pad(20, b, { lo: 'D3', hi: 'B4', vel: 0.56 }).pad(28, c, { lo: 'D3', hi: 'B4', vel: 0.44 }).pad(36, a, { lo: 'D3', hi: 'D5', voices: 4, vel: 0.56 });
  const low = s.part('basses', { db: -12.5, wet: 0.1 });
  low.bass(20, b, 'r:4', { lo: 'E1', vel: 0.58 }).bass(28, c, 'r:2', { lo: 'E1', vel: 0.5 }).bass(36, a, 'r:4', { lo: 'E1', vel: 0.6 });

  const snare = s.part('snare', { db: -12, pan: 0.1, wet: 0.3 });
  const drill = 'x..,o.,,x..,o.o.|x..,o.,,x.,,o,,,';
  snare.hits(0, 28, drill, 0.86).hits(28, 8, ',..,,...,..,,...', 0.8).hits(36, 8, drill);
  const taiko = s.part('taiko', { db: -9, wet: 0.2 });
  taiko.hits(4, 24, 'X.......x.......|X.......x.....o.').hits(36, 8, 'X.....o.x.......|X.....o.x...x.o.');
  s.part('gran', { db: -10, wet: 0.3 }).hits(28, 8, 'x...............');
  s.part('anvil', { db: -20, pan: -0.36, wet: 0.5 }).hits(4, 40, '................|............o...');
  return s.compile('combat_march', 44);
}

/** Seven beats, so the floor is never where the foot expects it. E minor with the flat second leaning in. */
export function tense(): Track {
  const s = new Song({ bpm: 232, meter: 7, space: 'crypt', trim: 0.0, cues: [0, 20, 36], breathe: [4, 0.04] });
  const intro = s.harmony('Em | % | % | %');
  const a = s.harmony('Em | Em | F^7/E | Em | Em/G | Am | F^7 | B7');
  const b = s.harmony('C^7 | C^7 | Am7 | Am7 | F^7 | F^7 | B7sus4 | B7');
  const c = s.harmony('Em:4 B/D#:3 | Bm7/D:4 A/C#:3 | C^7 | Am6 | Em:4 B/D#:3 | Bm7/D:4 A/C#:3 | C^7 | B7sus4:4 B7:3');
  const lead = 'B3:4 G3:3 | E3:4 -:3 | A3:4 F3:3 | E3:5 -:2 | B3:4 E4:3 | C4:4 A3:3 | A3:4 C4:3 | B3:5 -:2';

  const keys = s.part('piano', { db: -5, pan: -0.14, wet: 0.3, release: 0.12, bright: 0.7, sway: 0.1 });
  const limp = 'r:1 r:1 5:1 r:1 8:1 r:1 5:1';
  const run = { lo: 'B1', vel: 0.52, hold: 0.7 };
  keys.bass(0, intro, limp, run).bass(4, a, limp, run).bass(12, a, limp, { ...run, vel: 0.6 }).bass(20, b, limp, run).bass(36, a, limp, { ...run, vel: 0.66 });
  const pizz = s.part('pizz', { db: -4, pan: 0.18, wet: 0.36, sway: 0.1 });
  const cross = { unit: 1, lo: 'E3', hi: 'G4', voices: 3 } as const;
  pizz.figure(4, a, '0X . 1 . 2 . .', { ...cross, vel: 0.5 }).figure(12, a, '0X 2 1X 2 0X 1 2', { ...cross, vel: 0.52 }).figure(20, b, '0X 1 2X 1 2X 1 0', { ...cross, vel: 0.52 }).figure(36, a, '0X 2 1X 2 0X 1 2', { ...cross, vel: 0.6 });

  const cello = s.part('cello', { db: 0.5, pan: 0, wet: 0.46 });
  cello.line(4, lead, { vel: 0.62 }).line(12, lead, { vel: 0.68 });
  cello.line(28, 'E3:2 G3:2 F#3:3 | B3:4 A3:3 | E3:5 -:2 | F#3:4 C4:3 | E3:2 G3:2 F#3:3 | B3:4 A3:3 | E3:5 -:2 | -:7', { vel: 0.6 });
  cello.line(36, lead, { vel: 0.74 });
  const violin = s.part('violin', { db: -1, pan: 0.2, wet: 0.54 });
  violin.line(20, 'G4:4 B4:3 | E5:5 -:2 | C5:4 A4:3 | E4:5 -:2 | A4:4 C5:3 | F5:4 E5:3 | E5:7 | D#5:5 -:2', { vel: 0.58 });
  violin.line(36, 'E5:7 | B4:5 -:2 | C5:7 | B4:5 -:2 | G4:4 B4:3 | A4:7 | E5:4 C5:3 | D#5:5 -:2', { vel: 0.52 });
  const shake = s.part('tremolo', { db: -12, wet: 0.4 });
  shake.pad(12, a, { lo: 'E3', hi: 'C5', vel: 0.44 }).pad(20, b, { lo: 'E3', hi: 'C5', vel: 0.54 }).pad(36, a, { lo: 'E3', hi: 'C5', vel: 0.56 });
  const strings = s.part('strings', { db: -11, wet: 0.44 });
  strings.pad(28, c, { lo: 'E3', hi: 'B4', vel: 0.44 });
  const low = s.part('basses', { db: -11.5, wet: 0.12 });
  low.bass(12, a, 'r:7', { lo: 'E1', vel: 0.5 }).bass(20, b, 'r:7', { lo: 'E1', vel: 0.58 }).bass(28, c, 'r:7', { lo: 'E1', vel: 0.48 }).bass(36, a, 'r:7', { lo: 'E1', vel: 0.6 });

  s.part('tom', { db: -11.5, pan: -0.12, wet: 0.26 }).hits(4, 24, 'x...o..|x...o.,').hits(36, 8, 'X.,.x.o|X.,.xoo');
  s.part('taiko', { db: -12.5, wet: 0.24 }).hits(12, 16, 'x......').hits(36, 8, 'X......');
  s.part('gran', { db: -13.5, wet: 0.3 }).hits(0, 4, 'o......').hits(28, 8, 'o......');
  s.part('stick', { db: -20, pan: 0.34, wet: 0.36 }).hits(0, 28, 'o.,.o.,').hits(36, 8, 'o.,.o.,');
  return s.compile('combat_theme_tense', 44);
}

/** Late chapters. F# minor, slow and very heavy: the room is bigger than you are. */
export function grim(): Track {
  const s = new Song({ bpm: 90, meter: 4, space: 'nave', trim: 0.0, cues: [0, 16, 24], breathe: [4, 0.06] });
  const a = s.harmony('F#m | F#m/E | D^7 | D^7 | Bm7 | G^7 | C#7sus4 | C#7');
  const b = s.harmony('F#m | C#7/E# | C#m7/E | D#m7b5 | D^7 | G^7 | C#7sus4 | C#7');
  const lead = 'C#4:3 A3:1 | F#3:3 -:1 | A3:2 F#3:2 | C#4:3 -:1 | D4:2 B3:1 A3:1 | B3:2 F#3:1.5 -:.5 | G#3:2 F#3:2 | F3:3 -:1';

  const low = s.part('basses', { db: -7.5, wet: 0.14 });
  for (const [bar, h] of [[0, a], [8, a], [16, b], [24, a], [32, a]] as const) low.bass(bar, h, 'r:4', { lo: 'E1', vel: 0.6 });
  const tread = s.part('piano', { db: -3, pan: -0.14, wet: 0.36, release: 0.16, bright: 0.6, sway: 0.1, loose: 0.014 });
  const drag = 'r:1 r:.5 r:.5 r:1 -:1';
  tread.bass(0, a, drag, { lo: 'C2', vel: 0.6 }).bass(8, a, drag, { lo: 'C2', vel: 0.64 }).bass(24, a, drag, { lo: 'C2', vel: 0.64 }).bass(32, a, 'r:.5 r:.5 r:.5 r:.5 r:.5 r:.5 r:.5 -:.5', { lo: 'C2', vel: 0.66 });
  const cello = s.part('cello', { db: 0.5, pan: 0.06, wet: 0.48 });
  cello.line(0, '-:4 | -:4 | -:4 | -:4 | -:4 | -:4 | -:2 F#3:2 | F3:3 -:1', { vel: 0.5 });
  cello.line(8, lead, { vel: 0.66 }).line(32, lead, { vel: 0.74 });
  const choir = s.part('choir', { db: -7, wet: 0.5 });
  choir.pad(8, a, { lo: 'F#3', hi: 'C#5', vel: 0.42 }).pad(16, b, { lo: 'F#3', hi: 'C#5', vel: 0.56 }).pad(32, a, { lo: 'F#3', hi: 'E5', voices: 4, vel: 0.6 });
  const voice = s.part('voice', { db: 0, pan: -0.04, wet: 0.62 });
  voice.line(16, 'F#4:3 A4:1 | G#4:2 C#5:2 | _:2 B4:2 | F#4:3 -:1 | F#4:2 A4:2 | B4:4 | C#5:2 F#4:2 | F4:3 -:1', { vel: 0.6 });
  const shake = s.part('tremolo', { db: -12, wet: 0.44 });
  shake.pad(24, a, { lo: 'F#3', hi: 'D5', vel: 0.5 });
  const violin = s.part('violin', { db: -2, pan: 0.2, wet: 0.58 });
  violin.line(24, 'C#5:4 | _:3 -:1 | F#5:3 D5:1 | C#5:3 -:1 | B4:2 D5:2 | G5:2 F#5:1.5 -:.5 | F#5:4 | F5:3 -:1', { vel: 0.56 });
  const piano = s.part('piano', { db: -7, pan: 0.12, wet: 0.5 });
  piano.figure(0, a, '2 . . 1 . . . .', { unit: 0.5, lo: 'F#4', hi: 'F#5', voices: 3, ring: 5, vel: 0.44 });

  const taiko = s.part('taiko', { db: -7.7, wet: 0.3 });
  const doom = 'X.........o.x...|X.........o.....|X.........o.x...|X.......x...o.x.';
  taiko.hits(0, 16, doom).hits(24, 16, doom);
  s.part('gran', { db: -8.5, wet: 0.36 }).hits(0, 40, 'x...............');
  s.part('timpani', { db: -9, wet: 0.36 }).bass(16, b, '-:3 r:.5 r:.5', { lo: 'F#2', vel: 0.5 }).bass(32, a, '-:3 r:.5 r:.5', { lo: 'F#2', vel: 0.6 });
  s.part('snare', { db: -17, pan: 0.14, wet: 0.46 }).hits(8, 8, '........o......,').hits(24, 16, '....,...o......,');
  return s.compile('combat_grim', 40);
}

/** Late chapters, blood up. C# minor in five, a low piano that doesn't stop to breathe. */
export function frenzy(): Track {
  const s = new Song({ bpm: 158, meter: 5, space: 'crypt', trim: -1.0, cues: [0, 20, 36], breathe: [4, 0.03] });
  const intro = s.harmony('C#m | % | % | %');
  const a = s.harmony('C#m | C#m/B | A^7 | A^7 | F#m7 | F#m7 | D^7 | G#7');
  const b = s.harmony('A^7 | B | G#m7 | C#m | F#m7 | D^7 | G#7sus4 | G#7');
  const c = s.harmony('C#m:3 G#/C:2 | G#m7/B:3 A#m7b5:2 | A^7 | F#m7 | C#m:3 G#/C:2 | G#m7/B:3 A#m7b5:2 | A^7 | G#7sus4:3 G#7:2');
  const lead = 'G#4:3 E4:2 | C#4:4 -:1 | E4:3 C#4:2 | G#4:4 -:1 | A4:3 F#4:2 | E4:2 C#4:2 -:1 | F#4:3 A4:2 | G#4:4 -:1';

  const engine = s.part('piano', { db: -3, pan: -0.12, wet: 0.24, release: 0.16, bright: 0.6, sway: 0.1, loose: 0.014 });
  const teeth = 'r:.5 r:.5 8:.5 r:.5 r:.5 8:.5 r:.5 5:.5 r:.5 5:.5';
  const run = { lo: 'E1', vel: 0.56 };
  engine.bass(0, intro, teeth, { ...run, vel: 0.46 }).bass(4, a, teeth, run).bass(12, a, teeth, { ...run, vel: 0.62 }).bass(20, b, teeth, { ...run, vel: 0.62 }).bass(36, a, teeth, { ...run, vel: 0.7 });
  const upper = s.part('pizz', { db: -5, pan: 0.24, wet: 0.36, sway: 0.1 });
  const cross = { unit: 1, lo: 'E3', hi: 'A4', voices: 3 } as const;
  upper.figure(12, a, '1+2X . 0 1+2 .', { ...cross, vel: 0.56 }).figure(20, b, '1+2X . 0 1+2 .', { ...cross, vel: 0.56 }).figure(36, a, '1+2X 0 1 1+2X 0', { ...cross, vel: 0.62 });
  const cello = s.part('cello', { db: 0.5, pan: 0.02, wet: 0.4 });
  cello.line(4, lead, { vel: 0.66 }).line(12, lead, { vel: 0.7 }).line(36, lead, { vel: 0.76 });
  cello.line(28, 'C#3:2 E3:1 D#3:2 | G#3:3 F#3:2 | C#3:4 -:1 | E3:3 -:2 | C#3:2 E3:1 D#3:2 | G#3:3 F#3:2 | C#3:4 -:1 | -:5', { vel: 0.6 });
  const violin = s.part('violin', { db: 0, pan: 0.18, wet: 0.48 });
  violin.line(20, 'C#5:3 E5:2 | D#5:4 -:1 | B4:3 D#5:2 | G#4:4 -:1 | A4:3 C#5:2 | F#5:3 C#5:2 | C#5:5 | C5:4 -:1', { vel: 0.64 });
  violin.line(36, lead, { vel: 0.64, shift: 12 });
  const voice = s.part('voice', { db: -1, pan: -0.08, wet: 0.62 });
  voice.line(28, '-:5 | -:5 | E5:4 -:1 | C#5:3 A4:2 | -:5 | -:5 | E5:3 C#5:2 | D#5:2 C5:2 -:1', { vel: 0.52 });
  const choir = s.part('choir', { db: -8, wet: 0.5 });
  choir.pad(20, b, { lo: 'E3', hi: 'C#5', vel: 0.6 }).pad(28, c, { lo: 'E3', hi: 'C#5', vel: 0.48 }).pad(36, a, { lo: 'E3', hi: 'E5', voices: 4, vel: 0.6 });
  const low = s.part('basses', { db: -11.5, wet: 0.1 });
  low.bass(12, a, 'r:5', { lo: 'E1', vel: 0.54 }).bass(20, b, 'r:5', { lo: 'E1', vel: 0.6 }).bass(28, c, 'r:5', { lo: 'E1', vel: 0.5 }).bass(36, a, 'r:5', { lo: 'E1', vel: 0.64 });

  s.part('taiko', { db: -9, wet: 0.2 }).hits(0, 28, 'X.....x...|X.....x.o.').hits(36, 8, 'X..o..x.o.|X..o..x.xo');
  s.part('frame', { db: -9, pan: 0.3, wet: 0.2 }).hits(4, 24, '..,,o.,.,,').hits(36, 8, '..o,o.,.o,');
  s.part('gran', { db: -10, wet: 0.3 }).hits(28, 8, 'x.....o...');
  return s.compile('combat_frenzy', 44);
}

/** One that has a name. C minor, double strokes, the theme turned upside down in the horns and then thrown back. */
export function elite(): Track {
  const s = new Song({ bpm: 126, meter: 4, space: 'hall', trim: -2.0, cues: [0, 20, 36], breathe: [4, 0.03] });
  const intro = s.harmony('Cm | % | Cm | Db');
  const a = s.harmony('Cm | Cm | Ab^7 | Bb | Cm | Ab^7 | G7sus4 | G7');
  const claim = s.harmony('Cm:2 Fm/Ab:2 | Bb7sus4:2 G7sus4:2 | Ab^7 | G7 | Cm:2 Fm/Ab:2 | Bb7sus4:2 G7sus4:2 | Db^7 | G7');
  const c = s.harmony('Cm | Cm | Db/C | Db/C | Ab^7 | Fm7 | G7sus4 | G7');
  const chug = 'r:.5 r:.5 r:.5 -:.25 r:.25 r:.5 r:.25 8:.25 r:.5 r:.5';

  const engine = s.part('piano', { db: -2, pan: -0.1, wet: 0.26, release: 0.16, bright: 0.6, sway: 0.1, loose: 0.014 });
  const run = { lo: 'G1', vel: 0.62 };
  engine.bass(0, intro, chug, run).bass(4, a, chug, run).bass(12, claim, chug, run).bass(20, a, chug, run).bass(36, claim, chug, { ...run, vel: 0.7 }).bass(44, a, chug, { ...run, vel: 0.72 });
  const upper = s.part('pizz', { db: -5, pan: 0.22, wet: 0.36, sway: 0.1 });
  const stab = { unit: 0.5, lo: 'G3', hi: 'C5', voices: 3 } as const;
  upper.figure(4, a, '. . . 0+1+2 . . 0+1+2 .', { ...stab, vel: 0.56 }).figure(12, claim, '. . . 0+1+2 . . 0+1+2 .', { ...stab, vel: 0.56 }).figure(20, a, '0 1 2 0+1+2X 0 1 0+1+2X 1', { ...stab, vel: 0.56 }).figure(36, claim, '0 1 2 0+1+2X 0 1 0+1+2X 1', { ...stab, vel: 0.6 }).figure(44, a, '0 1 2 0+1+2X 0 1 0+1+2X 1', { ...stab, vel: 0.62 });

  const horn = s.part('horn', { db: 0, pan: -0.08, wet: 0.52 });
  const turned = 'C4:1.5 Ab3:.5 Bb3:1 F3:1 | _:1 G3:1 C3:1.5 -:.5 | -:4 | -:4 | C4:1.5 Ab3:.5 Bb3:1 F3:1 | _:1 G3:1 C3:1.5 -:.5 | Ab3:2 F3:2 | G3:3 -:1';
  horn.line(12, turned, { vel: 0.7 }).line(36, turned, { vel: 0.76 });
  horn.line(28, 'C3:4 | _:3 -:1 | Db3:4 | _:3 -:1 | C3:4 | Ab2:3 -:1 | G2:4 | _:3 -:1', { vel: 0.56 });
  const cello = s.part('cello', { db: 0.5, pan: 0.06, wet: 0.4 });
  cello.line(4, 'G3:2 Eb3:1 D3:1 | C3:3 -:1 | Eb3:2 C3:2 | F3:2 D3:1.5 -:.5 | G3:2 Eb3:1 C3:1 | Eb3:2 Ab3:2 | G3:2 C3:2 | B2:3 -:1', { vel: 0.7 });
  cello.line(20, 'C4:1 Eb4:1 D4:1 G4:1 | _:1 F4:1 C4:1.5 -:.5 | Eb4:2 C4:2 | D4:3 -:1 | C4:1 Eb4:1 D4:1 G4:1 | _:1 F4:1 C4:1.5 -:.5 | G4:2 F4:2 | D4:2 B3:1.5 -:.5', { vel: 0.72 });
  const violin = s.part('violin', { db: 0, pan: 0.18, wet: 0.48 });
  violin.line(14, 'Eb5:2 C5:1 G4:1 | B4:3 -:1 | -:4 | -:4 | F5:2 Db5:2 | D5:2 B4:1.5 -:.5', { vel: 0.6 });
  violin.line(44, 'C5:1 Eb5:1 D5:1 G5:1 | _:1 F5:1 C5:1.5 -:.5 | Eb5:2 C5:2 | D5:3 -:1 | C5:1 Eb5:1 D5:1 G5:1 | _:1 F5:1 C5:1.5 -:.5 | G5:2 F5:2 | D5:2 B4:1.5 -:.5', { vel: 0.7 });
  const shake = s.part('tremolo', { db: -10, wet: 0.4 });
  shake.pad(28, c, { lo: 'G3', hi: 'D5', vel: 0.54 }).pad(36, claim, { lo: 'G3', hi: 'D5', vel: 0.5 });
  const choir = s.part('choir', { db: -7, wet: 0.54 });
  choir.pad(4, a, { lo: 'Eb3', hi: 'C5', vel: 0.4 }).pad(12, claim, { lo: 'Eb3', hi: 'C5', vel: 0.54 }).pad(44, a, { lo: 'Eb3', hi: 'D5', voices: 4, vel: 0.64 });
  const low = s.part('basses', { db: -10.5, wet: 0.1 });
  low.bass(4, a, 'r:4', { lo: 'F1', vel: 0.5 }).bass(12, claim, 'r:4', { lo: 'F1', vel: 0.58 }).bass(28, c, 'r:4', { lo: 'F1', vel: 0.56 }).bass(36, claim, 'r:4', { lo: 'F1', vel: 0.62 }).bass(44, a, 'r:4', { lo: 'F1', vel: 0.64 });

  const taiko = s.part('taiko', { db: -8, wet: 0.2 });
  const double = 'X.x.....xx..o...|X.x.....xx..o.x.';
  taiko.hits(0, 28, double).hits(28, 8, 'X...............|........x...o.x.').hits(36, 16, double);
  s.part('snare', { db: -14, pan: 0.1, wet: 0.28 }).hits(4, 24, '....x..,....x.,,').hits(36, 16, '....x..,....x.o,');
  s.part('anvil', { db: -19, pan: -0.34, wet: 0.46 }).hits(12, 8, 'o...............|................').hits(36, 16, 'o...............|................');
  const bell = s.part('bell', { db: -5, pan: 0.3, wet: 0.66 });
  for (const bar of [0, 12, 20, 28, 36, 44]) bell.line(bar, 'C3:4', { vel: 0.44 });
  s.part('gran', { db: -8, wet: 0.3 }).hits(28, 8, 'x...............');
  return s.compile('combat_elite', 52);
}
