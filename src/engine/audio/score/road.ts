/** Between fights: the map, early and deep, and the moment a body gives out. */
import { Song, type Track } from './song';

/** Chapters 1 to 6. Walking down with a lantern: plucked steps, a cello that says little. */
export function map(): Track {
  const s = new Song({ bpm: 84, meter: 4, space: 'hall', trim: 2.5, cues: [0, 10, 18, 34], breathe: [8, 0.07] });
  const intro = s.harmony('Dm | Dm/C');
  const a = s.harmony('Dm:2 A/C#:2 | Am7/C:2 Bm7b5:2 | Bb^7 | Gm7 | Dm/A | A7sus4:2 A7:2 | Bb^7 | Gm6:2 A7:2 | Dm | Dm/C | Bb^7 | F/A | Gm7 | Dm/F | Em7b5 | A7');
  const b = s.harmony('Bb^7 | C/Bb | Am7 | Dm | Gm7 | C7 | F^7 | A7/E | Dm:2 A/C#:2 | Am7/C:2 Bm7b5:2 | Bb^7 | Gm7 | Em7b5 | A7 | Bb^7 | A7sus4');
  const c = s.harmony('Dm | Dm/C | Bb^7 | Gm7 | Dm | Dm/C | Bb^7 | A7sus4:2 A7:2');

  const steps = s.part('pizz', { db: -3, pan: -0.12, wet: 0.3 });
  const walk = { lo: 'E2', vel: 0.5 };
  steps.bass(0, intro, 'r:1 5:1 r:1 5:1', walk).bass(2, a, 'r:1 5:1', walk).bass(18, b, 'r:1 5:1', walk).bass(34, c, 'r:1 5:1', { ...walk, vel: 0.42 });
  const harp = s.part('harp', { db: -5, pan: 0.22, fan: 0.16, wet: 0.42 });
  const drops = { unit: 0.5, lo: 'F3', hi: 'E5', voices: 4, ring: 3 } as const;
  harp.figure(2, a, '. 1 . 2 . 3 . 0', { ...drops, vel: 0.36 });
  harp.figure(18, b, '0 1 2 3 2 1 3 2', { ...drops, vel: 0.42 });
  harp.figure(34, c, '. . . 3 . 2 . .', { ...drops, vel: 0.4 });

  const cello = s.part('cello', { db: 0, pan: 0.04, wet: 0.44 });
  cello.line(2, 'D4:1.5 F4:.5 E4:1 A4:1 | _:1 G4:1 D4:2 | -:4 | Bb4:1.5 A4:.5 G4:1 D4:1 | F4:2 E4:1 D4:1 | D4:2 C#4:2 | D4:3 -:1 | -:4', { vel: 0.56 });
  cello.line(18, 'D4:4 | C4:4 | C4:2 A3:2 | F3:3 -:1 | G3:4 | Bb3:4 | A3:3 -:1 | G3:2 C#4:2', { vel: 0.44 });
  cello.line(26, 'D4:1.5 F4:.5 E4:1 A4:1 | _:1 G4:1 D4:2 | -:1 D4:1 F4:2 | Bb4:2 G4:1 D4:1 | G4:2 E4:2 | C#4:3 -:1 | D4:3 -:1 | -:4', { vel: 0.62 });
  const violin = s.part('violin', { db: -2, pan: 0.2, wet: 0.5 });
  violin.line(10, 'A4:2 F4:1 D4:1 | C5:2 A4:2 | D5:3 -:1 | A4:3 -:1 | Bb4:1 A4:1 G4:2 | F4:2 A4:2 | G4:1 F4:1 E4:2 | C#4:3 -:1', { vel: 0.48 });
  violin.line(26, '-:4 | -:4 | A4:4 | F4:4 | D5:4 | G4:2 C#5:2 | F5:2 D5:1.5 -:.5 | -:4', { vel: 0.44 });
  const flute = s.part('flute', { db: 0, pan: -0.16, wet: 0.5 });
  flute.line(18, 'F5:3 D5:1 | E5:2 G4:2 | C5:3 E5:1 | D5:2 A4:1.5 -:.5 | Bb4:2 F5~:2 | E5:2 Bb4:2 | A4:3 -:1 | G4:2 C#5:2', { vel: 0.5 });

  const strings = s.part('strings', { db: -12, wet: 0.46 });
  strings.pad(10, s.harmony('Dm | Dm/C | Bb^7 | F/A | Gm7 | Dm/F | Em7b5 | A7'), { lo: 'D3', hi: 'A4', vel: 0.44 });
  strings.pad(18, b, { lo: 'D3', hi: 'C5', vel: 0.52 });
  strings.pad(34, c, { lo: 'D3', hi: 'A4', vel: 0.38 });
  s.part('frame', { db: -11, pan: 0.05, wet: 0.24 }).hits(0, 42, 'o.......,.......');
  return s.compile('map_theme', 42);
}

/** Chapters 7 on. No path any more, only depth: choir, a bell far below, single piano notes. */
export function mapDeep(): Track {
  const s = new Song({ bpm: 63, meter: 4, space: 'nave', trim: 1.8, cues: [0, 8, 16, 24], breathe: [4, 0.08] });
  const a = s.harmony('Fm | Fm/Eb | Db^7 | Db^7 | Bbm9 | Gb^7 | C7sus4 | C7');
  const b = s.harmony('Fm | C7/E | Cm7/Eb | Dm7b5 | Db^7 | Gb^7 | C7sus4 | C7');

  const choir = s.part('choir', { db: -7, wet: 0.6 });
  const seat = { lo: 'F3', hi: 'C5' } as const;
  choir.pad(0, a, { ...seat, vel: 0.44 }).pad(8, b, { ...seat, vel: 0.5 }).pad(16, a, { ...seat, vel: 0.4 }).pad(24, b, { ...seat, vel: 0.56 });
  const piano = s.part('piano', { db: -1, pan: 0.14, fan: 0.2, wet: 0.55 });
  const drops = { unit: 1, lo: 'F4', hi: 'F5', voices: 3, ring: true } as const;
  piano.figure(0, a, '. 2 . 0', { ...drops, vel: 0.4 });
  piano.figure(8, b, '. 1 . 2', { ...drops, vel: 0.42 });
  piano.line(16, 'C5:1.5 Ab4:.5 G4:2 | -:4 | F5:2 C5:2 | -:4 | Db5:1.5 C5:.5 Bb4:2 | -:4 | C5:2 F4:2 | E4:3 -:1', { vel: 0.5 });
  piano.figure(24, b, '. 2 1 0', { ...drops, vel: 0.44 });
  const cello = s.part('cello', { db: 1, pan: -0.12, wet: 0.5 });
  cello.line(8, 'F3:3 Ab3:1 | G3:2 C4:2 | _:2 Bb3:2 | F3:3 -:1 | Ab3:3 F3:1 | Bb3:4 | Bb3:2 G3:2 | E3:3 -:1', { vel: 0.58 });
  const voice = s.part('voice', { db: 0, pan: 0.05, wet: 0.7 });
  voice.line(24, 'F4:3 Ab4:1 | G4:2 C5:2 | _:2 Bb4:2 | F4:3 -:1 | Ab4:2 C5:2 | Bb4:4 | F4:2 G4:2 | E4:3 -:1', { vel: 0.56 });
  const strings = s.part('strings', { db: -12, wet: 0.5, attack: 0.9 });
  strings.pad(16, a, { lo: 'C4', hi: 'F5', vel: 0.44 }).pad(24, b, { lo: 'C4', hi: 'F5', vel: 0.5 });
  const low = s.part('basses', { db: -7, wet: 0.2, attack: 0.6 });
  for (const [bar, h] of [[0, a], [8, b], [16, a], [24, b]] as const) low.bass(bar, h, 'r:4', { lo: 'F1', vel: 0.52 });
  s.part('bell', { db: -5, pan: -0.35, wet: 0.75 }).line(3, 'F3:4', { vel: 0.36 }).line(11, 'F3:4', { vel: 0.4 }).line(19, 'F3:4', { vel: 0.36 }).line(27, 'F3:4', { vel: 0.44 });
  s.part('gran', { db: -10, wet: 0.35 }).hits(0, 32, 'o.......|....,...');
  return s.compile('map_theme_deep', 32);
}

/** Dead again. The theme loses its breath before the last note; the Grove is already calling. */
export function death(): Track {
  const s = new Song({ bpm: 58, meter: 3, space: 'nave', trim: 0.9, cues: [0], breathe: [4, 0.16] });
  const a = s.harmony('Fm | C/E | Cm7/Eb | Dm7b5 | Dbm | Fm/C | Gm7b5 | C7sus4:2 C7:1');
  const b = s.harmony('Db^7 | Ab/C | Bbm7 | Fm/Ab | Gm7b5 | C7 | Db^7 | C7sus4:2 C7:1');

  const voice = s.part('voice', { db: 1, pan: 0.04, wet: 0.65 });
  voice.line(0, 'F4:2 Ab4:1 | G4:3 | C5:2 Bb4:1 | -:3 | Ab4:2 E4:1 | F4:2.5 -:.5 | Db5:2 Bb4:1 | G4:2 -:1', { vel: 0.56 });
  voice.line(8, 'C5:3 | Eb5:2 C5~:1 | Db5:2 Bb4:1 | Ab4:2.5 -:.5 | Bb4:2 F4:1 | E4:2 G4:1 | F4:3 | -:3', { vel: 0.54 });
  const piano = s.part('piano', { db: -2, pan: -0.1, fan: 0.2, wet: 0.42 });
  const hand = { unit: 0.5, bass: 'E2', lo: 'F3', hi: 'F4', voices: 3, ring: true } as const;
  piano.figure(0, a, '0 . 2 . 3 .', { ...hand, vel: 0.42 }).figure(8, b, '0 1 2 3 2 1', { ...hand, vel: 0.44 }).figure(16, a, '0 . 2 . 3 .', { ...hand, vel: 0.4 });
  const cello = s.part('cello', { db: 0, pan: 0.12, wet: 0.5 });
  cello.line(8, 'F3:3 | Eb3:3 | Db3:3 | C3:2.5 -:.5 | Bb2:3 | C3:3 | Db3:3 | C3:2.5 -:.5', { vel: 0.46 });
  cello.line(16, 'F3:2 Ab3:1 | G3:3 | C4:2 Bb3:1 | -:3 | Ab3:2 E3:1 | F3:2.5 -:.5 | Db4:2 Bb3:1 | G3:2 -:1', { vel: 0.6 });
  const strings = s.part('strings', { db: -10, wet: 0.55, attack: 0.9 });
  strings.pad(4, s.harmony('Dbm | Fm/C | Gm7b5 | C7sus4:2 C7:1'), { lo: 'E3', hi: 'C5', vel: 0.36 });
  strings.pad(8, b, { lo: 'F3', hi: 'C5', vel: 0.5 }).pad(16, a, { lo: 'E3', hi: 'C5', vel: 0.44 });
  return s.compile('death_theme', 24);
}
