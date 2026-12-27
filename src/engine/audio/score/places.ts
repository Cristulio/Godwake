/**
 * The places where nobody is fighting: title, town, Grove, library, shop, events.
 *
 * One theme runs through the whole score, six notes long: 1 b3 2 5 4 1.
 * Its last note always lands on a chord that isn't home (the sixth degree,
 * most often). Only `ending_theme` lets it rest.
 */
import { Song, type Track } from './song';

/** Felt piano and one voice. The bass sinks by half steps under the theme. */
export function title(): Track {
  const s = new Song({ bpm: 72, meter: 3, space: 'hall', trim: 0.4, cues: [0], breathe: [4, 0.14] });
  const intro = s.harmony('Amadd9 | % | F^7 | %');
  const a = s.harmony('Am | E/G# | Em7/G | F#m7b5 | F^7 | Dm7 | E7sus4 | E7 | Am | E/G# | Em7/G | F#m7b5 | Dm9/F | E7sus4:2 E7:1 | Am | Am/G');
  const b = s.harmony('F^7 | C/E | Dm7 | Am/C | Bm7b5 | E7 | Am | Am/G | F^7 | C/E | Dm9 | G7sus4:2 G7:1 | C | E7/B | F^7 | E7sus4:2 E7:1');
  const a2 = s.harmony('Am | E/G# | Em7/G | F#m7b5 | F^7 | Dm7 | E7sus4 | E7 | Am | E/G# | Em7/G | F#m7b5 | Dm9/F | E7sus4:2 E7:1 | F^7 | E7sus4');
  const out = s.harmony('Amadd9 | E/G# | Em7/G | F#m7b5 | F^7 | % | E7sus4 | E7');
  const theme = 'A4:2 C5:1 | B4:3 | E5:2 D5:1 | A4:3 | C5:2 A4:1 | F5:2 E5:1 | E5:1 D5:1 B4:1 | G#4:3 | A4:2 C5:1 | B4:3 | E5:2 D5:1 | A4:3 | F5:2 C5:1 | B4:2 G#4:1 | A4:3 | -:3';

  const hand = s.part('piano', { db: -7, pan: -0.05, fan: 0.22, wet: 0.34 });
  const left = { unit: 0.5, bass: 'E2', lo: 'E3', hi: 'E4', voices: 3, ring: true } as const;
  hand.figure(0, intro, '0 2 3 1 3 2', { ...left, vel: 0.54 });
  hand.figure(4, a, '0 1 2 3 2 1', { ...left, vel: 0.46 });
  hand.figure(20, b, '0 1 3 2 3 1', { ...left, vel: 0.44 });
  hand.figure(36, a2, '0 1 2 3 2 1', { ...left, vel: 0.5 });
  hand.figure(52, out, '0 2 3 . . .', { ...left, vel: 0.44 });

  const lead = s.part('piano', { db: 0, pan: 0.08, wet: 0.42 });
  lead.line(4, theme, { vel: 0.62 });
  lead.line(20, '-:3 | -:3 | -:3 | -:3 | -:3 | -:3 | -:1 E5:1 C5:1 | B4:2 A4:1', { vel: 0.42 });
  lead.line(52, 'A4:2 C5:1 | B4:3 | E5:2 D5:1 | A4:3 | -:3 | -:1 E5:2 | -:1 D5:2 | B4:3', { vel: 0.42 });

  const voice = s.part('voice', { db: 0.5, pan: 0.06, wet: 0.6 });
  voice.line(20, 'E5:3 | G5:2 E5~:1 | F5:2 D5:1 | E5:2.5 -:.5 | D5:2 F5~:1 | E5:1 D5:1 B4:1 | C5:2.5 -:.5 | -:3 | A5:3 | G5:2 E5~:1 | F5:1 E5:1 C5:1 | D5:2.5 -:.5 | E5:2 G5~:1 | E5:2 D5:1 | A4:3 | -:3', { vel: 0.56 });
  voice.line(36, '-:3 | E5:3 | G5:2.5 -:.5 | E5:2 C5:1 | A5:2 G5:1 | F5:2.5 -:.5 | A5:2 E5~:1 | G#5:2 -:1 | A5:2 E5:1 | E5:2.5 -:.5 | G5:2 B5~:1 | A5:2 -:1 | A5:2 F5:1 | E5:3 | _:2.5 -:.5 | -:3', { vel: 0.52 });

  const cello = s.part('cello', { db: 0, pan: -0.18, wet: 0.45 });
  cello.line(12, 'E3:3 | _:3 | G3:3 | C4:2 A3~:1 | A3:3 | B3:2 D4:1 | C4:3 | -:3', { vel: 0.42 });
  cello.line(20, 'C4:3 | _:3 | A3:3 | C4:3 | F3:3 | G#3:3 | A3:2.5 -:.5 | -:1 E4:1 D4:1 | C4:3 | _:3 | F3:3 | G3:3 | G3:3 | G#3:3 | C4:2 A3~:1 | B3:2.5 -:.5', { vel: 0.44 });
  cello.line(36, theme, { vel: 0.68, shift: -12 });

  const strings = s.part('strings', { db: -9, wet: 0.5 });
  const bed = { lo: 'F3', hi: 'C5', voices: 3 } as const;
  strings.pad(12, s.harmony('Am | E/G# | Em7/G | F#m7b5 | Dm9/F | E7sus4:2 E7:1 | Am | Am/G'), { ...bed, vel: 0.4 });
  strings.pad(20, b, { ...bed, vel: 0.5 });
  strings.pad(36, a2, { ...bed, voices: 4, hi: 'E5', vel: 0.58 });
  strings.pad(52, s.harmony('Amadd9 | E/G# | Em7/G | F#m7b5'), { ...bed, vel: 0.3 });

  const low = s.part('basses', { db: -9, wet: 0.15 });
  low.bass(20, b, 'r:3', { lo: 'E1', vel: 0.5 });
  low.bass(36, a2, 'r:3', { lo: 'E1', vel: 0.62 });
  return s.compile('title_theme', 60);
}

/** Wakeford. A guitar by a fire, a cello that knew better days. The middle is the memory of the library by the sea. */
export function hub(): Track {
  const s = new Song({ bpm: 76, meter: 4, space: 'hall', trim: 1.5, cues: [0, 18, 34], breathe: [4, 0.09] });
  const intro = s.harmony('Amadd9 | %');
  const a = s.harmony('Amadd9 | F^7 | Dm9 | E7 | Am | F^9 | Dm7 | Am/E:1.5 E7:2.5 | Am | F^7 | Dm7 | E7 | Am:2 E/G#:2 | Em7/G:2 F^7:2 | Dm7 | E7sus4:2 E7:2');
  const c = s.harmony('C | G/B | Am7 | Em7 | F^7 | C/E | Dm7 | G7sus4:2 G7:2 | C | G/B | C7/Bb | F/A | Fm/Ab | C/G | D7/F# | E7sus4:2 E7:2');
  const song = 'A4:2.5 C5:.5 B4:1 | A4:1.5 G4:.5 F4:2 | E4:2 D4:1.5 -:.5 | E4:1 G#4:2 B4:1 | A4:2.5 -:.5 E5:1 | C5:1.5 A4:.5 G4:2 | F4:1 E4:2 D4:1 | C4:1.5 B3:1.5 -:1 | E5:2.5 D5:.5 C5:1 | C5:1 A4:2 -:1 | F4:1.5 E4:1.5 D4:1 | B3:1 G#4:1.5 -:1.5';
  const theme = 'A4:1.5 C5:.5 B4:1 E5:1 | _:1 D5:1 A4:1.5 -:.5 | F4:1 E4:1 D4:1.5 -:.5 | E4:2 G#4:2';

  const guitar = s.part('guitar', { db: -4, pan: -0.22, fan: 0.12, wet: 0.24 });
  const pick = { unit: 0.5, bass: 'E2', lo: 'B2', hi: 'E4', voices: 4, ring: true } as const;
  guitar.figure(0, intro, '0 2 3 4 2 3 1 3', { ...pick, vel: 0.5 });
  guitar.figure(2, a, '0 2 3 1 4 3 2 3', { ...pick, vel: 0.5 });
  guitar.figure(18, c, '0 2 4 3 1 3 2 3', { ...pick, vel: 0.46 });
  guitar.figure(34, a, '0 2 3 1 4 3 2 3', { ...pick, vel: 0.52 });

  const cello = s.part('cello', { db: 0, pan: 0.12, wet: 0.42 });
  cello.line(2, song, { vel: 0.6 });
  cello.line(14, theme, { vel: 0.66 });
  cello.line(26, 'G3:4 | B3:4 | C4:4 | C4:3 A3:1 | Ab3:4 | G3:4 | A3:4 | E3:2.5 -:1.5', { vel: 0.44 });
  cello.line(34, song, { vel: 0.62, shift: -12 });
  cello.line(46, theme, { vel: 0.68, shift: -12 });

  const piano = s.part('piano', { db: 0, pan: 0.16, wet: 0.36 });
  piano.line(18, 'E5:2.5 D5:.5 C5:1 | D5:2 B4:1 G4:1 | C5:2.5 B4:.5 A4:1 | G4:3 -:1 | A4:1.5 C5:.5 E5:2 | D5:1 C5:1 G4:2 | F5:1.5 E5:.5 D5:1 A4:1 | C5:2 B4:2', { vel: 0.55 });
  piano.line(38, '-:2 E5:1 C5:1 | A4:2 -:2 | -:4 | -:4 | -:2 A5:1 E5:1 | C5:3 -:1 | -:4 | -:4 | -:2 E5:2 | C5:2 -:2 | -:4 | -:1 B4:1 E5:2', { vel: 0.36 });

  const violin = s.part('violin', { db: -1, pan: 0.28, wet: 0.52 });
  violin.line(26, 'E5:2.5 D5:.5 C5:1 | G5:2 D5:2 | E5:2 C5:1 G4:1 | A4:1.5 C5:.5 F5:2 | F5:1.5 Eb5:.5 C5:2 | E5:2 D5:1 C5:1 | D5:1 C5:1 A4:2 | B4:2 G#4:1.5 -:.5', { vel: 0.56 });
  violin.line(42, '-:4 | C5:4 | A4:4 | G#4:3 -:1 | C5:2 E5:2 | G5:2 E5:1.5 -:.5 | A4:4 | B4:3 -:1', { vel: 0.46 });

  const strings = s.part('strings', { db: -11, wet: 0.45 });
  strings.pad(10, s.harmony('Am | F^7 | Dm7 | E7 | Am:2 E/G#:2 | Em7/G:2 F^7:2 | Dm7 | E7sus4:2 E7:2'), { lo: 'F3', hi: 'C5', vel: 0.44 });
  strings.pad(18, c, { lo: 'F3', hi: 'C5', vel: 0.54 });
  strings.pad(34, a, { lo: 'F3', hi: 'E5', voices: 4, vel: 0.5 });
  const low = s.part('basses', { db: -11, wet: 0.12 });
  low.bass(18, c, 'r:4', { lo: 'E1', vel: 0.54 });
  low.bass(34, a, 'r:4', { lo: 'E1', vel: 0.5 });
  s.part('gran', { db: -12, wet: 0.2 }).hits(2, 48, 'o...............', 0.9);
  return s.compile('hub_theme', 50);
}

/** The Grove. Harp under old trees, the theme on glass at half speed, a wooden flute that finds one bright chord. */
export function grove(): Track {
  const s = new Song({ bpm: 72, meter: 4, space: 'forest', trim: 2.2, cues: [0, 8, 16, 32], breathe: [4, 0.08] });
  const still = s.harmony('Em | Emadd9 | Am | Amadd9 | Em | C^7 | B7 | Em');
  const wide = s.harmony('Em | Bm/F# | G:2 D/F#:2 | C^7 | Am7 | Em/G | F#m7b5 | B7sus4:2 B7:2');
  const song = s.harmony('Em | A/C# | C^7 | G/B | Am7 | Em/G | F#m7b5 | B7 | Em | A/C# | C^7 | G/B | Am7 | B7sus4:2 B7:2 | C^7 | B7sus4');
  const deep = s.harmony('Em | B7/D# | G/D:2 A7/C#:2 | C^7 | Am7 | Em/B | B7sus4:2 B7:2 | Em');

  const harp = s.part('harp', { db: -3, pan: -0.12, fan: 0.3, wet: 0.36 });
  const sweep = { unit: 0.5, bass: 'B1', lo: 'B2', hi: 'B4', voices: 4, ring: true } as const;
  harp.figure(0, still, '0 1 2 3 4 3 2 1', { ...sweep, vel: 0.5 });
  harp.figure(8, wide, '0 1 2 3 4 3 2 1', { ...sweep, vel: 0.46 });
  harp.figure(16, song, '0 2 3 4 3 2 4 3', { ...sweep, vel: 0.5 });
  harp.figure(32, deep, '0 1 2 3 4 3 2 1', { ...sweep, vel: 0.44 });

  const glass = s.part('glass', { db: 0, pan: 0.2, wet: 0.6 });
  glass.line(4, '-:4 | -:4 | -:2 D#5:2 | E5:4', { vel: 0.42 });
  glass.line(8, 'E5:3 G5:1 | F#5:2 B5:2 | _:2 A5:2 | E5:4 | -:2 E5:2 | B5:4 | A5:2 E5:2 | F#5:2 D#5:2', { vel: 0.56 });
  glass.line(28, '-:4 | -:4 | B5:2 G5:2 | F#5:2 -:2', { vel: 0.4 });
  glass.line(36, 'C6:2 A5:2 | B5:2 G5:2 | E5:2 D#5:2 | -:4', { vel: 0.44 });

  const flute = s.part('flute', { db: 1, pan: 0.1, wet: 0.5 });
  flute.line(16, 'B4:3 E5:1 | C#5:2 A4:2 | B4:3 G4:1 | D5:2 B4:1.5 -:.5 | C5:2 E5:1 D5:1 | B4:3.5 -:.5 | A4:2 C5:1 E5~:1 | D#5:3 -:1 | G5:2 F#5:1 E5:1 | C#5:3 E5:1 | B4:2 G4:2 | D5:3 -:1 | C5:1 B4:1 A4:2 | E5:2 D#5:2 | E5:3.5 -:.5 | -:4', { vel: 0.56 });

  const choir = s.part('choir', { db: -8, wet: 0.6 });
  choir.pad(4, s.harmony('Em | C^7 | B7 | Em'), { lo: 'E3', hi: 'B4', vel: 0.4 });
  choir.pad(8, wide, { lo: 'E3', hi: 'B4', vel: 0.46 });
  choir.pad(24, s.harmony('Em | A/C# | C^7 | G/B | Am7 | B7sus4:2 B7:2 | C^7 | B7sus4'), { lo: 'E3', hi: 'B4', vel: 0.48 });
  choir.pad(32, deep, { lo: 'E3', hi: 'B4', vel: 0.4 });
  const cello = s.part('cello', { db: -1, pan: -0.15, wet: 0.45 });
  cello.line(32, 'E3:3 G3:1 | F#3:2 B3:2 | _:2 A3:2 | E3:3.5 -:.5 | -:4 | -:4 | -:4 | -:4', { vel: 0.6 });
  const low = s.part('basses', { db: -12, wet: 0.15 });
  low.bass(8, wide, 'r:4', { lo: 'B0', vel: 0.44 });
  low.bass(16, song, 'r:4', { lo: 'B0', vel: 0.46 });
  low.bass(32, deep, 'r:4', { lo: 'B0', vel: 0.5 });
  s.part('gran', { db: -12, wet: 0.25 }).hits(0, 40, 'o...............');
  return s.compile('grove_theme', 40);
}

/** The Sage's tower. A music box over old paper; the middle recalls the town's memory theme in three. */
export function library(): Track {
  const s = new Song({ bpm: 150, meter: 6, space: 'parlour', trim: 4.6, cues: [0, 16, 32], breathe: [4, 0.1] });
  const a = s.harmony('Bm:4 F#/A#:2 | F#m7/A | G^7 | D/F# | Em9 | Bm/D | C#m7b5 | F#7sus4:3 F#7:3');
  const b = s.harmony('D | A/C# | Bm7 | F#m7 | G^7 | D/F# | Em7 | A7sus4:3 A7:3 | D | A/C# | D7/C | G/B | Gm/Bb | D/A | E7/G# | F#7sus4:3 F#7:3');
  const end = s.harmony('G^7 | D/F# | Em9 | F#7sus4:3 F#7:3');
  const theme = 'B4:3 D5:1 C#5:2 | F#5:4 E5:2 | B4:5 -:1 | -:2 D5:2 A4:2 | G4:3 F#4:1 B4:2 | D5:4 C#5:2 | E5:2 C#5:2 G4:2 | F#4:3 A#4:3';

  const box = s.part('box', { db: -6, pan: 0.18, fan: 0.2, wet: 0.45 });
  const tines = { unit: 1, lo: 'F#5', hi: 'D7', voices: 3 } as const;
  box.figure(0, a, '0 1 2 1 2 1', { ...tines, vel: 0.42 });
  box.figure(8, a, '2 1 0 2 1 0', { ...tines, vel: 0.4 });
  box.line(16, 'F#6:4 E6:2 | E6:3 C#6:3 | D6:4 C#6:2 | A5:5 -:1 | B5:3 D6:1 F#6:2 | E6:2 D6:3 -:1 | G6:3 F#6:1 E6:2 | D6:3 C#6:3', { vel: 0.62 });
  box.figure(24, s.harmony('D | A/C# | D7/C | G/B | Gm/Bb | D/A | E7/G# | F#7sus4:3 F#7:3'), '0 2 1 2 0 1', { ...tines, vel: 0.36 });
  box.figure(32, a, '0 1 2 1 2 1', { ...tines, vel: 0.42 });
  box.figure(40, end, '2 . 1 . 0 .', { ...tines, vel: 0.34 });

  const piano = s.part('piano', { db: -1, pan: -0.08, wet: 0.3 });
  piano.line(0, theme, { vel: 0.52 });
  piano.line(32, theme, { vel: 0.56 });
  piano.line(40, 'B4:5 -:1 | -:2 A4:4 | G4:6 | F#4:3 -:3', { vel: 0.4 });
  const left = s.part('piano', { db: -7, pan: -0.16, wet: 0.28 });
  const under = { unit: 1, bass: 'D2', lo: 'D3', hi: 'D4', voices: 3, ring: true } as const;
  left.figure(0, a, '0 . 2 . 3 .', { ...under, vel: 0.4 });
  left.figure(8, a, '0 . 1 2 3 2', { ...under, vel: 0.42 });
  left.figure(16, b, '0 1 2 3 2 1', { ...under, vel: 0.44 });
  left.figure(32, a, '0 . 1 2 3 2', { ...under, vel: 0.42 });
  left.figure(40, end, '0 . 2 . 3 .', { ...under, vel: 0.34 });

  const cello = s.part('cello', { db: 0, pan: 0.05, wet: 0.36 });
  cello.line(8, theme, { vel: 0.58, shift: -12 });
  cello.line(16, 'F#3:6 | E3:6 | D3:6 | C#3:5 -:1 | B3:6 | A3:6 | G3:6 | E3:5 -:1', { vel: 0.38 });
  const violin = s.part('violin', { db: -2, pan: 0.2, wet: 0.45 });
  violin.line(24, 'F#5:4 E5:2 | A5:3 E5:3 | F#5:3 D5:3 | B4:2 D5:1 G5:2.5 -:.5 | G5:3 F5:1 D5:2 | F#5:3 E5:1 D5:2 | E5:2 D5:2 B4:2 | C#5:3 A#4:2.5 -:.5', { vel: 0.56 });
  const strings = s.part('strings', { db: -12, wet: 0.4 });
  strings.pad(16, b, { lo: 'F#3', hi: 'D5', vel: 0.48 });
  strings.pad(32, a, { lo: 'F#3', hi: 'D5', vel: 0.38 });
  return s.compile('library_theme', 44);
}

/** The merchant: a squeezebox waltz in a cellar. Friendly, and counting your coins. */
export function shop(): Track {
  const s = new Song({ bpm: 116, meter: 3, space: 'parlour', trim: 2.4, cues: [0, 20, 36], breathe: [8, 0.05] });
  const vamp = s.harmony('Gm | Gm/F | Eb^7 | D7');
  const a = s.harmony('Gm | Gm/F | Eb^7 | D7 | Gm | Cm6 | D7 | Gm | Cm7 | F7 | Bb^7 | Eb^7 | Am7b5 | D7 | Gm | D7sus4:2 D7:1');
  const b = s.harmony('Bb^7 | F/A | Gm7 | Dm/F | Eb^7 | Bb/D | Cm7 | F7sus4:2 F7:1 | Bb | D7/A | Gm | Gm/F | Eb^7 | Cm6 | D7sus4 | D7');
  const a2 = s.harmony('Gm | D7/F# | Dm7/F | Eb^7 | Cm7 | Gm/Bb | Am7b5 | D7 | Cm7 | F7 | Bb^7 | Eb^7 | Am7b5 | D7 | Gm | D7');

  const pizz = s.part('pizz', { db: -1, pan: -0.1, wet: 0.24 });
  const guitar = s.part('guitar', { db: -9, pan: -0.28, wet: 0.24 });
  const chop = { unit: 1, lo: 'G3', hi: 'D5', voices: 3, ring: 0.7 } as const;
  for (const [bar, h] of [[0, vamp], [4, a], [20, b], [36, a2]] as const) {
    pizz.bass(bar, h, 'r:3', { lo: 'D2', vel: 0.62 });
    guitar.figure(bar, h, '. 0+1+2 0+1+2', { ...chop, vel: 0.44 });
  }

  const reed = s.part('reed', { db: -2, pan: 0.12, wet: 0.3 });
  reed.line(4, 'D5:2 Bb4:1 | A4:2 G4:1 | -:1 G4:1 Bb4:1 | A4:2 F#4:1 | G4:2 Bb4:1 | D5:1 C5:1 A4:1 | Bb4:1 A4:1 F#4:1 | G4:2 -:1 | Eb5:2 C5:1 | A4:2 C5:1 | D5:2 Bb4:1 | G4:2 Bb4:1 | C5:2 A4:1 | F#4:2 A4:1 | Bb4:1 A4:1 G4:1 | A4:2 -:1', { vel: 0.6 });
  reed.pad(36, a2, { lo: 'G3', hi: 'D5', vel: 0.28 });
  const cello = s.part('cello', { db: -1, pan: 0.02, wet: 0.34 });
  cello.line(12, 'G3:3 | F3:3 | D3:3 | G3:3 | Eb3:3 | D3:3 | G3:2 -:1 | -:3', { vel: 0.4 });
  cello.line(20, 'D4:3 | C4:3 | Bb3:3 | A3:2 -:1 | G3:3 | F3:3 | Eb3:3 | F3:2 -:1 | D4:3 | C4:3 | Bb3:3 | _:2 -:1 | G3:3 | Eb3:3 | D3:3 | _:2 -:1', { vel: 0.44 });
  const violin = s.part('violin', { db: -1, pan: 0.24, wet: 0.36 });
  violin.line(20, 'F5:2 D5:1 | C5:3 | D5:2 Bb4:1 | A4:2 -:1 | G4:2 Bb4:1 | D5:3 | Eb5:2 D5:1 | C5:2 A4:1 | F5:2 D5:1 | F#5:2 D5:1 | G5:2 D5~:1 | Bb4:2 -:1 | G4:1 D5:2 | C5:2 Eb5:1 | D5:2 G4:1 | A4:1 F#4:2', { vel: 0.56 });
  const solo = s.part('guitar', { db: 0, pan: -0.05, wet: 0.3 });
  solo.line(36, 'G4:2 Bb4:1 | A4:3 | D5:2 C5:1 | G4:3 | Eb5:1 C5:1 G4:1 | Bb4:2 G4:1 | A4:1 C5:1 Eb5:1 | D5:3 | Eb5:1 D5:1 C5:1 | A4:1 F4:1 A4:1 | D5:1 C5:1 Bb4:1 | G4:3 | C5:1 Bb4:1 A4:1 | F#4:1 D4:1 F#4:1 | G4:3 | -:3', { vel: 0.62 });
  const strings = s.part('strings', { db: -13, wet: 0.36 });
  strings.pad(20, b, { lo: 'F3', hi: 'D5', vel: 0.48 });
  return s.compile('shop_theme', 52);
}

/** Something is on offer and the price isn't written down. The theme starts, and stops one note short, every time. */
export function event(): Track {
  const s = new Song({ bpm: 58, meter: 4, space: 'crypt', trim: 5, cues: [0, 8, 16] });
  const a = s.harmony('Asus2 | Asus2 | F^7#11/A | F^7#11/A | Em7/A | Bb^7/A | Dm9/A | E7sus4');
  const b = s.harmony('Dm9 | Bb^7 | Am/C | F^7#11 | Dm/F | Bm7b5 | E7sus4 | E7b9');

  const glass = s.part('glass', { db: 1, pan: 0.16, wet: 0.6 });
  glass.line(0, 'A4:3 C5:1 | B4:2 E5:2 | _:4 | -:4 | -:4 | -:4 | -:2 E5:2 | D5:4', { vel: 0.5 });
  glass.line(16, 'A5:3 C6:1 | B5:2 E5:2 | _:4 | -:4 | B4:4 | -:4 | A4:4 | -:4', { vel: 0.42 });
  const piano = s.part('piano', { db: -1, pan: -0.14, fan: 0.12, wet: 0.45 });
  piano.figure(0, a, '0 . 2 . . 3 . .', { unit: 0.5, bass: 'A1', lo: 'A2', hi: 'E4', voices: 3, ring: true, vel: 0.42 });
  piano.figure(8, b, '0 . 1 . 3 . 2 .', { unit: 0.5, bass: 'A1', lo: 'A2', hi: 'E4', voices: 3, ring: true, vel: 0.46 });
  piano.figure(16, a, '0 . . . 3 . . 2', { unit: 0.5, bass: 'A1', lo: 'A2', hi: 'E4', voices: 3, ring: true, vel: 0.38 });
  const cello = s.part('cello', { db: 0, pan: 0.05, wet: 0.5 });
  cello.line(8, 'A3:3 F3:1 | D4:4 | C4:2 A3:2 | B3:3 -:1 | A3:2 F4:2 | D4:3 B3:1 | A3:4 | F4:2 E4:1.5 -:.5', { vel: 0.52 });
  const shake = s.part('tremolo', { db: -14, wet: 0.5 });
  shake.pad(4, s.harmony('Em7/A | Bb^7/A | Dm9/A | E7sus4'), { lo: 'A3', hi: 'E5', vel: 0.34 });
  shake.pad(20, s.harmony('Em7/A | Bb^7/A | Dm9/A | E7sus4'), { lo: 'A3', hi: 'E5', vel: 0.42 });
  const strings = s.part('strings', { db: -9, wet: 0.5, attack: 1.2 });
  strings.pad(8, b, { lo: 'D3', hi: 'A4', vel: 0.5 });
  const choir = s.part('choir', { db: -13, wet: 0.7, attack: 1.4 });
  choir.pad(16, a, { lo: 'A3', hi: 'E5', vel: 0.42 });
  const low = s.part('basses', { db: -10, wet: 0.2, attack: 0.9 });
  low.bass(0, a, 'r:4', { lo: 'E1', vel: 0.42 });
  low.bass(8, b, 'r:4', { lo: 'E1', vel: 0.5 });
  low.bass(16, a, 'r:4', { lo: 'E1', vel: 0.42 });
  s.part('bell', { db: -9, pan: -0.3, wet: 0.7 }).line(7, 'E4:4', { vel: 0.4 }).line(15, 'E4:4', { vel: 0.46 });
  return s.compile('event_theme', 24);
}
