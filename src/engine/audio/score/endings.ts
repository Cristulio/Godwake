/** After the last fights. */
import { Song, type Track } from './song';

/** Out of the Pit. It is over and nobody cheers; then the town's memory tune, because your sister is here to hum it. */
export function victory(): Track {
  const s = new Song({ bpm: 74, meter: 4, space: 'hall', trim: 1.3, cues: [0], breathe: [4, 0.1] });
  const intro = s.harmony('Fadd9 | C/E | Dm9 | G7sus4');
  const a = s.harmony('Am:2 E/G#:2 | Em7/G:2 F^7:2 | F^7 | G7sus4:2 G7:2 | Am:2 E/G#:2 | Em7/G:2 F^7:2 | Dm9 | G7sus4:2 G7:2');
  const c = s.harmony('C | G/B | Am7 | Em7 | F^7 | C/E | Dm7 | G7sus4:2 G7:2 | C | G/B | C7/Bb | F/A | Fm/Ab | C/G | D7/F# | G7sus4:2 G7:2');
  const end = s.harmony('F^7 | C/E | Dm9 | G7sus4 | F^7 | Fm6 | C | Cadd9');
  const theme = 'A4:1.5 C5:.5 B4:1 E5:1 | _:1 D5:1 A4:1.5 -:.5';

  const hand = s.part('piano', { db: -5, pan: -0.1, fan: 0.2, wet: 0.36 });
  const left = { unit: 0.5, bass: 'E2', lo: 'E3', hi: 'E4', voices: 3, ring: true } as const;
  hand.figure(0, intro, '0 . 2 . 3 . . .', { ...left, vel: 0.4 }).figure(4, a, '0 . 2 3', { ...left, vel: 0.42 }).figure(12, c, '0 2 3 2 1 2 3 2', { ...left, vel: 0.46 }).figure(28, end, '0 . 2 . 3 . 1 .', { ...left, vel: 0.4 });
  const lead = s.part('piano', { db: 0, pan: 0.1, wet: 0.42 });
  lead.line(4, `${theme} | -:2 A4:1 G4:1 | C5:2 B4:1.5 -:.5 | ${theme} | F5:1.5 E5:.5 D5:1 A4:1 | C5:2 B4:2`, { vel: 0.52 });
  lead.line(28, 'A4:1.5 C5:.5 E5:2 | D5:1 C5:1 G4:2 | F4:2 E4:1 D4:1 | C5:3 -:1 | A4:2 E5:2 | D5:2 Ab4:2 | G4:4 | -:4', { vel: 0.46 });
  const cello = s.part('cello', { db: 1, pan: -0.14, wet: 0.44 });
  cello.line(12, 'E4:2.5 D4:.5 C4:1 | D4:2 B3:1 G3:1 | C4:2.5 B3:.5 A3:1 | G3:3 -:1 | A3:1.5 C4:.5 E4:2 | D4:1 C4:1 G3:2 | F4:1.5 E4:.5 D4:1 A3:1 | C4:2 B3:1.5 -:.5', { vel: 0.6 });
  cello.line(20, 'G3:4 | B3:4 | C4:4 | C4:3 A3:1 | Ab3:4 | G3:4 | A3:4 | G3:2.5 -:1.5', { vel: 0.46 });
  cello.line(28, 'C4:4 | G3:4 | A3:4 | F3:3 -:1 | A3:4 | Ab3:4 | G3:4 | E3:3 -:1', { vel: 0.44 });
  const violin = s.part('violin', { db: 0, pan: 0.2, wet: 0.5 });
  violin.line(20, 'E5:2.5 D5:.5 C5:1 | G5:2 D5:2 | E5:2 C5:1 G4:1 | A4:1.5 C5:.5 F5:2 | F5:1.5 Eb5:.5 C5:2 | E5:2 D5:1 C5:1 | D5:1 C5:1 A4:2 | C5:2 B4:1.5 -:.5', { vel: 0.6 });
  const strings = s.part('strings', { db: -9, wet: 0.5 });
  strings.pad(8, s.harmony('Am:2 E/G#:2 | Em7/G:2 F^7:2 | Dm9 | G7sus4:2 G7:2'), { lo: 'E3', hi: 'C5', vel: 0.42 }).pad(12, c, { lo: 'E3', hi: 'E5', voices: 4, vel: 0.56 }).pad(28, end, { lo: 'E3', hi: 'C5', vel: 0.44 });
  const low = s.part('basses', { db: -9, wet: 0.12 });
  low.bass(12, c, 'r:4', { lo: 'E1', vel: 0.54 }).bass(28, end, 'r:4', { lo: 'E1', vel: 0.44 });
  s.part('gran', { db: -13, wet: 0.24 }).hits(12, 16, 'o...............');
  return s.compile('victory_theme', 36);
}

/** Going home. The title theme in the major, and its sixth note finally comes down on the ground. */
export function ending(): Track {
  const s = new Song({ bpm: 72, meter: 3, space: 'hall', trim: -0.6, cues: [0], breathe: [4, 0.13] });
  const intro = s.harmony('Aadd9 | % | D^7 | %');
  const a = s.harmony('A | E/G# | F#m7 | D^7 | Bm7 | A/C# | Bm7/D | E7sus4:2 E7:1 | A | E/G# | F#m7 | D^7 | Bm7 | E7sus4:2 E7:1 | A | A/G#');
  const b = s.harmony('A | E/G# | A7/G | D/F# | Dm/F | A/E | B7/D# | E7sus4:2 E7:1 | A | E/G# | F#m7 | C#m7 | D^7 | A/C# | Bm7 | E7sus4:2 E7:1');
  const home = s.harmony('A | E/G# | A/E:2 E7:1 | A | D^7 | Dm6 | A/E | E7sus4:2 E7:1 | A | E/G# | A/E:2 E7:1 | A | D/A | Dm/A | A | Aadd9');
  const theme = 'A4:2 C#5:1 | B4:3 | E5:2 D5:1 | A4:3';

  const hand = s.part('piano', { db: -6, pan: -0.06, fan: 0.22, wet: 0.36 });
  const left = { unit: 0.5, bass: 'E2', lo: 'E3', hi: 'E4', voices: 3, ring: true } as const;
  hand.figure(0, intro, '0 2 3 1 3 2', { ...left, vel: 0.4 }).figure(4, a, '0 1 2 3 2 1', { ...left, vel: 0.42 }).figure(20, b, '0 1 3 2 3 1', { ...left, vel: 0.46 }).figure(36, home, '0 1 2 3 2 1', { ...left, vel: 0.48 });
  const lead = s.part('piano', { db: 0, pan: 0.08, wet: 0.42 });
  lead.line(4, `${theme} | F#5:2 D5:1 | E5:2 C#5:1 | D5:1 B4:1 F#4:1 | A4:2 G#4:1 | ${theme} | F#5:2 D5:1 | B4:2 G#4:1 | A4:3 | -:3`, { vel: 0.58 });
  lead.line(48, '-:3 | -:3 | A5:3 | E5:3', { vel: 0.34 });
  const violin = s.part('violin', { db: 0, pan: 0.18, wet: 0.48 });
  violin.line(20, 'C#5:2 B4:1 | E5:1.5 B4:1.5 | C#5:1.5 A4:1.5 | F#4:1 A4:.5 D5:1.5 | D5:1.5 C5:.5 A4:1 | C#5:1.5 B4:.5 A4:1 | B4:1 A4:1 F#4:1 | A4:2 G#4:1', { vel: 0.56 });
  violin.line(36, '-:3 | E5:3 | C#5:2 B4:1 | C#5:3 | F#5:2 E5:1 | F5:2 D5:1 | E5:2 C#5:1 | B4:2.5 -:.5 | A5:2 E5:1 | G#5:3 | E5:2 G#5:1 | A5:3 | F#5:3 | F5:3 | E5:3 | _:2 -:1', { vel: 0.54 });
  const voice = s.part('voice', { db: 1, pan: 0.02, wet: 0.58 });
  voice.line(28, 'E5:2 C#5:1 | B4:2.5 -:.5 | A4:2 C#5:1 | G#4:2.5 -:.5 | F#5:2 C#5:1 | E5:2.5 -:.5 | D5:2 B4:1 | A4:2 G#4:.5 -:.5', { vel: 0.58 });
  voice.line(36, `${theme} | -:3 | -:3 | -:3 | -:3 | ${theme} | _:3 | _:2.5 -:.5 | -:3 | -:3`, { vel: 0.64 });
  const cello = s.part('cello', { db: 0, pan: -0.16, wet: 0.44 });
  cello.line(12, 'E3:3 | _:3 | C#4:3 | A3:3 | D4:2 B3:1 | A3:2 G#3:1 | A3:2.5 -:.5 | -:1 E4:1 C#4:1', { vel: 0.46 });
  cello.line(20, 'A3:3 | G#3:3 | G3:3 | F#3:3 | F3:3 | E3:3 | D#3:3 | E3:2.5 -:.5 | C#4:3 | B3:3 | A3:3 | G#3:3 | F#3:3 | E3:3 | D3:3 | E3:2.5 -:.5', { vel: 0.48 });
  cello.line(36, `${theme} | F#4:2 A3:1 | B3:3 | C#4:3 | E3:2.5 -:.5 | ${theme} | D3:3 | _:3 | A3:3 | _:2 -:1`.replaceAll('A4', 'A3').replaceAll('C#5', 'C#4').replaceAll('B4', 'B3').replaceAll('E5', 'E4').replaceAll('D5', 'D4'), { vel: 0.6 });
  const strings = s.part('strings', { db: -9, wet: 0.5 });
  strings.pad(12, s.harmony('A | E/G# | F#m7 | D^7 | Bm7 | E7sus4:2 E7:1 | A | A/G#'), { lo: 'E3', hi: 'C#5', vel: 0.4 }).pad(20, b, { lo: 'E3', hi: 'C#5', vel: 0.52 }).pad(36, home, { lo: 'E3', hi: 'E5', voices: 4, vel: 0.62 });
  const choir = s.part('choir', { db: -13, wet: 0.6 });
  choir.pad(44, s.harmony('A | E/G# | A/E:2 E7:1 | A | D/A | Dm/A | A | Aadd9'), { lo: 'E3', hi: 'C#5', vel: 0.5 });
  const low = s.part('basses', { db: -9, wet: 0.14 });
  low.bass(20, b, 'r:3', { lo: 'E1', vel: 0.52 }).bass(36, home, 'r:3', { lo: 'E1', vel: 0.6 });
  return s.compile('ending_theme', 52);
}
