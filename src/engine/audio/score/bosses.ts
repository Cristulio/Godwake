/**
 * Bosses turn the theme against you: upside down, half speed, in the lowest
 * voices (1 b6 b7 4 5 1). Layer 1 brings the war drums; layer 2 brings your own
 * theme, right side up, over theirs. The two are written to fit note for note.
 */
import { Song, type Track } from './song';

/** D minor with a flat second. A slow machine that has already decided. */
export function boss(): Track {
  const s = new Song({ bpm: 96, meter: 4, space: 'nave', trim: -1.6, cues: [0, 20], breathe: [4, 0.05] });
  const intro = s.harmony('Dm | Dm | Eb/D | Dm');
  const a = s.harmony('Dm:2 Eb:2 | Gm/D:2 Dm:2 | F:2 C#dim7/E:2 | Dm | Dm:2 Eb:2 | Gm/D:2 Bb/D:2 | F:2 C#dim7/E:2 | Dm');
  const claim = s.harmony('Dm:3 Bb:1 | C:2 A7/G:2 | A7/G:2 A7:2 | Dm | Dm:3 Bb:1 | C:2 A7/G:2 | A7/G:2 A7:2 | Bb^7');
  const c = s.harmony('Gm | Gm | Eb^7 | Eb^7 | Bb/D | Cm7 | A7sus4 | A7');
  const low3 = 'D3:2 Eb3:2 | D3:1 C3:1 D3:2 | F3:2 E3:2 | D3:3 -:1';
  const turned = 'D3:3 Bb2:1 | C3:2 G2:2 | _:2 A2:2 | D3:3 -:1';
  const yours = 'D5:3 F5:1 | E5:2 A5:2 | _:2 G5:2 | D5:3 -:1';

  const engine = s.part('piano', { db: -3, pan: -0.1, wet: 0.32, release: 0.16, bright: 0.6, sway: 0.1, loose: 0.014 });
  const gear = 'r:.5 r:.25 r:.25 r:.5 r:.5';
  const run = { lo: 'A1', vel: 0.56 };
  engine.bass(0, intro, 'r:1 -:1', run).bass(4, a, gear, run).bass(12, claim, gear, { ...run, vel: 0.62 }).bass(28, a, gear, { ...run, vel: 0.62 }).bass(36, claim, gear, { ...run, vel: 0.68 });
  const horn = s.part('horn', { db: 1, pan: -0.06, wet: 0.52 });
  horn.line(4, low3, { vel: 0.62 }).line(8, low3, { vel: 0.66 }).line(12, turned, { vel: 0.7 }).line(16, turned, { vel: 0.74 });
  horn.line(28, low3, { vel: 0.7 }).line(32, low3, { vel: 0.74 }).line(36, turned, { vel: 0.78 }).line(40, turned, { vel: 0.8 });
  const low = s.part('basses', { db: -8, wet: 0.12 });
  low.bass(0, intro, 'r:4', { lo: 'D1', vel: 0.6 }).bass(4, a, 'r:4', { lo: 'D1', vel: 0.56 }).bass(12, claim, 'r:4', { lo: 'D1', vel: 0.64 }).bass(20, c, 'r:4', { lo: 'D1', vel: 0.5 }).bass(28, a, 'r:4', { lo: 'D1', vel: 0.6 }).bass(36, claim, 'r:4', { lo: 'D1', vel: 0.66 });
  const choir = s.part('choir', { db: -8, wet: 0.5 });
  choir.pad(8, s.harmony('Dm:2 Eb:2 | Gm/D:2 Bb/D:2 | F:2 C#dim7/E:2 | Dm'), { lo: 'F3', hi: 'C5', vel: 0.46 }).pad(12, claim, { lo: 'F3', hi: 'C5', vel: 0.54 }).pad(20, c, { lo: 'F3', hi: 'C5', vel: 0.44 }).pad(36, claim, { lo: 'F3', hi: 'D5', vel: 0.6 });
  const cello = s.part('cello', { db: 1, pan: 0.1, wet: 0.52 });
  cello.line(20, 'D4:3 Bb3:1 | G3:3 -:1 | Bb3:2 G3:2 | D4:3 -:1 | F4:2 D4:2 | Eb4:2 C4:2 | D4:4 | C#4:3 -:1', { vel: 0.64 });
  s.part('timpani', { db: -6, wet: 0.28 }).bass(0, intro, 'r:1.5 r:.5 -:2', { lo: 'A2', vel: 0.62 }).bass(4, a, 'r:2', { lo: 'A2', vel: 0.6 }).bass(12, claim, 'r:1.5 r:.5 r:2', { lo: 'A2', vel: 0.64 }).bass(28, a, 'r:2', { lo: 'A2', vel: 0.66 }).bass(36, claim, 'r:1.5 r:.5 r:2', { lo: 'A2', vel: 0.7 });
  s.part('taiko', { db: -9, wet: 0.22 }).hits(4, 16, 'X.......x...o...|X.......x.....o.').hits(28, 16, 'X.....o.x...o...|X.......x...x.o.');
  const bell = s.part('bell', { db: -4, pan: -0.28, wet: 0.7 });
  for (const bar of [0, 4, 12, 20, 28, 36]) bell.line(bar, 'D3:4', { vel: 0.46 });
  s.part('gran', { db: -8, wet: 0.36 }).hits(0, 4, 'x...............').hits(20, 8, 'x.........o.....');

  const war = s.part('taiko', { db: -12.5, pan: 0.16, wet: 0.24, layer: 1 });
  war.hits(0, 44, '..o...o.x.o...o.|..o...o.x.o.x.o.');
  s.part('snare', { db: -15.5, pan: -0.18, wet: 0.3, layer: 1 }).hits(0, 44, '....x..,....x..,|....x..,....x,o,');
  const shake = s.part('tremolo', { db: -13.8, wet: 0.36, layer: 1 });
  shake.pad(0, intro, { lo: 'A3', hi: 'D5', vel: 0.5 }).pad(4, a, { lo: 'A3', hi: 'D5', vel: 0.54 }).pad(12, claim, { lo: 'A3', hi: 'D5', vel: 0.58 }).pad(20, c, { lo: 'A3', hi: 'D5', vel: 0.5 }).pad(28, a, { lo: 'A3', hi: 'D5', vel: 0.58 }).pad(36, claim, { lo: 'A3', hi: 'D5', vel: 0.62 });

  const voice = s.part('voice', { db: -1.3, pan: 0.04, wet: 0.62, layer: 2 });
  voice.line(4, '-:4 | -:4 | A4:2 G4:2 | F4:3 -:1 | -:4 | -:4 | A4:2 Bb4:2 | A4:3 -:1', { vel: 0.6 }).line(12, yours, { vel: 0.72 }).line(16, yours, { vel: 0.74 }).line(28, '-:4 | -:4 | A4:2 G4:2 | F4:3 -:1 | -:4 | -:4 | A4:2 Bb4:2 | A4:3 -:1', { vel: 0.62 }).line(36, yours, { vel: 0.76 }).line(40, yours, { vel: 0.78 });
  const violin = s.part('violin', { db: -6.5, pan: 0.2, wet: 0.52, layer: 2 });
  violin.line(12, yours, { vel: 0.66 }).line(16, yours, { vel: 0.7 }).line(20, 'G4:4 | D5:3 -:1 | G4:4 | Bb4:3 -:1 | D5:4 | G5:2 Eb5:2 | E5:4 | _:3 -:1', { vel: 0.6 }).line(36, yours, { vel: 0.72 }).line(40, yours, { vel: 0.74 });
  const upper = s.part('piano', { db: -9, pan: 0.24, wet: 0.46, sway: 0.1, layer: 2 });
  for (const [bar, h] of [[4, a], [12, claim], [28, a], [36, claim]] as const) upper.figure(bar, h, '0 1 2 1', { unit: 0.5, lo: 'A3', hi: 'D5', voices: 3, vel: 0.58 });
  return s.compile('boss_theme', 44);
}

/** A masked ball. Bb minor in three, polite until the floor drops. */
export function dire(): Track {
  const s = new Song({ bpm: 122, meter: 3, space: 'nave', trim: -3, cues: [0, 36], breathe: [4, 0.06] });
  const intro = s.harmony('Bbm | Bbm | B^7/Bb | F7');
  const a = s.harmony('Bbm | Bbm | F7/A | F7 | Bbm/Ab | Gm7b5 | Gb^7 | F7 | Bbm | Bbm | F7/A | F7 | Ebm7 | Bbm/Db | C7b9 | F7');
  const claim = s.harmony('Bbm:2 Gb:1 | Ab | Ebmadd9:2 F7:1 | Gb^7 | Bbm:2 Gb:1 | Ab | Ebmadd9:2 F7:1 | Bbm');
  const c = s.harmony('Gb^7 | Db/F | Ebm7 | Bbm/Db | B^7 | Gb/Bb | F7sus4 | F7');
  const turned = 'Bb3:2 Gb3:1 | Ab3:3 | Eb3:2 F3:1 | Bb3:2 -:1';
  const yours = 'Bb4:2 Db5:1 | C5:3 | F5:2 Eb5:1 | Bb4:2 -:1';
  const dance = 'F5:2 Db5:1 | Bb4:2 -:1 | C5:2 Eb5:1 | A4:2 -:1 | F5:2 Db5:1 | Db5:1 Bb4:1 G4:1 | F4:1 Bb4:1 Db5:1 | C5:2 A4:1 | F5:2 Db5:1 | Bb4:2 -:1 | C5:2 Eb5:1 | A4:2 -:1 | Gb5:2 Eb5:1 | F5:1 Db5:1 Bb4:1 | Db5:1 Bb4:1 G4:1 | A4:2 -:1';

  const plan = [[4, a], [20, claim], [28, c], [36, a], [52, claim]] as const;
  const heel = s.part('basses', { db: -8, wet: 0.16, attack: 0.05, release: 0.25 });
  heel.bass(0, intro, 'r:2 -:1', { lo: 'F1', vel: 0.62 });
  const pizz = s.part('pizz', { db: -1, pan: -0.14, wet: 0.28 });
  const hand = s.part('piano', { db: -6, pan: 0.16, wet: 0.4, sway: 0.1 });
  for (const [bar, h] of plan) {
    heel.bass(bar, h, 'r:2 -:1', { lo: 'F1', vel: 0.62 });
    pizz.bass(bar, h, 'r:3', { lo: 'F2', vel: 0.62 });
    hand.figure(bar, h, '. 0+1+2 0+1+2', { unit: 1, lo: 'F3', hi: 'C5', voices: 3, vel: bar === 28 ? 0.44 : 0.54 });
  }
  const violin = s.part('violin', { db: 1, pan: 0.1, wet: 0.52 });
  violin.line(4, dance, { vel: 0.66 }).line(36, dance, { vel: 0.7 });
  const box = s.part('box', { db: -4, pan: 0.3, wet: 0.5 });
  box.line(0, 'F6:1 Db6:1 Bb5:1 | F6:1 Db6:1 Bb5:1 | Gb6:1 Eb6:1 B5:1 | A5:3', { vel: 0.5 }).line(28, 'F6:2 Db6:1 | Ab5:3 | Gb6:2 Db6:1 | F5:3 | Eb6:2 Bb5:1 | Db6:3 | Bb5:2 C6:1 | A5:3', { vel: 0.52 });
  const horn = s.part('horn', { db: 1, pan: -0.1, wet: 0.56 });
  horn.line(20, turned, { vel: 0.72 }).line(24, turned, { vel: 0.76 }).line(52, turned, { vel: 0.8 }).line(56, turned, { vel: 0.82 });
  const cello = s.part('cello', { db: 1, pan: -0.02, wet: 0.52 });
  cello.line(12, 'Db4:3 | Bb3:2 -:1 | A3:3 | Eb3:2 -:1 | Gb3:3 | F3:2 -:1 | E3:3 | F3:2 -:1', { vel: 0.5 }).line(28, 'Bb3:3 | Ab3:3 | Gb3:2 Bb3:1 | F3:2 -:1 | B3:3 | Bb3:2 Db4:1 | C4:3 | A3:2 -:1', { vel: 0.6 });
  const choir = s.part('choir', { db: -7, wet: 0.5 });
  choir.pad(20, claim, { lo: 'F3', hi: 'Db5', vel: 0.56 }).pad(28, c, { lo: 'F3', hi: 'Db5', vel: 0.48 }).pad(52, claim, { lo: 'F3', hi: 'Db5', vel: 0.62 });
  s.part('taiko', { db: -10, wet: 0.26 }).hits(4, 24, 'X....o|X.....').hits(36, 24, 'X....o|X..o..');
  s.part('gran', { db: -8, wet: 0.4 }).hits(0, 4, 'x..').hits(28, 8, 'x..|...');
  s.part('timpani', { db: -7, wet: 0.3 }).bass(20, claim, 'r:1 r:1 r:1', { lo: 'F2', vel: 0.6 }).bass(52, claim, 'r:1 r:1 r:1', { lo: 'F2', vel: 0.66 });

  s.part('taiko', { db: -14.6, pan: -0.16, wet: 0.24, layer: 1 }).hits(0, 60, '..x.xo|..x.oo');
  s.part('snare', { db: -15.6, pan: 0.18, wet: 0.32, layer: 1 }).hits(0, 60, '..x.x,');
  const shake = s.part('tremolo', { db: -13, wet: 0.36, layer: 1 });
  shake.pad(0, intro, { lo: 'A3', hi: 'F5', vel: 0.48 });
  for (const [bar, h] of plan) shake.pad(bar, h, { lo: 'A3', hi: 'F5', vel: 0.56 });
  const voice = s.part('voice', { db: -1.4, pan: 0.02, wet: 0.62, layer: 2 });
  voice.line(12, 'Bb4:3 | Db5:2 -:1 | C5:3 | A4:2 -:1 | Gb4:3 | F4:2 -:1 | E4:3 | F4:2 -:1', { vel: 0.6 }).line(20, yours, { vel: 0.72 }).line(24, yours, { vel: 0.74 }).line(28, 'Bb4:3 | Ab4:2 -:1 | Db5:3 | F5:2 -:1 | Eb5:3 | Db5:2 -:1 | Bb4:3 | A4:2 -:1', { vel: 0.62 }).line(52, yours, { vel: 0.78 }).line(56, yours, { vel: 0.8 });
  const upper = s.part('piano', { db: -9, pan: 0.28, wet: 0.46, sway: 0.1, layer: 2 });
  for (const [bar, h] of plan) upper.figure(bar, h, '0 1 2 1 2 1', { unit: 0.5, lo: 'A3', hi: 'F5', voices: 3, vel: 0.58 });
  return s.compile('boss_theme_dire', 60);
}

/** F minor in triplets. Whatever it was, it isn't thinking any more. */
export function wrath(): Track {
  const s = new Song({ bpm: 104, meter: 4, space: 'hall', trim: -2.5, cues: [0, 20], breathe: [4, 0.04] });
  const intro = s.harmony('Fm | Fm | Gb/F | Fm');
  const a = s.harmony('Fm | Fm | Db^7 | Gb | Ab | Db^7 | Gm7b5 | C7');
  const claim = s.harmony('Fm:3 Db:1 | Eb:2 C7/Bb:2 | C7/Bb:2 C7:2 | Fm | Fm:3 Db:1 | Eb:2 C7/Bb:2 | C7/Bb:2 C7:2 | Db^7');
  const c = s.harmony('Bbm7 | Bbm7 | Gb^7 | Gb^7 | Db/F | Ebm7 | C7sus4 | C7');
  const lead = 'C4:2 Ab3:1 G3:1 | F3:3 -:1 | Db4:2 C4:1 Ab3:1 | Bb3:3 -:1 | C4:2 Eb4:2 | Db4:2 Ab3:1.5 -:.5 | Bb3:2 G3:2 | E3:3 -:1';
  const turned = 'F3:3 Db3:1 | Eb3:2 Bb2:2 | _:2 C3:2 | F3:3 -:1';
  const yours = 'F4:3 Ab4:1 | G4:2 C5:2 | _:2 Bb4:2 | F4:3 -:1';

  const third = 1 / 3;
  const engine = s.part('piano', { db: -3, pan: -0.12, wet: 0.26, release: 0.16, bright: 0.6, sway: 0.1, loose: 0.014 });
  const gallop = { unit: third, bass: 'G1', lo: 'F2', hi: 'F3', voices: 1 } as const;
  const teeth = '0X 0 0 0X 0 0 0X 0 0 0X 0 0';
  engine.figure(0, intro, teeth, { ...gallop, vel: 0.46 }).figure(4, a, teeth, { ...gallop, vel: 0.52 }).figure(12, claim, teeth, { ...gallop, vel: 0.56 }).figure(28, a, teeth, { ...gallop, vel: 0.58 }).figure(36, claim, teeth, { ...gallop, vel: 0.62 });
  const cello = s.part('cello', { db: 2, pan: 0.06, wet: 0.4 });
  cello.line(4, lead, { vel: 0.72 }).line(28, lead, { vel: 0.76 });
  cello.line(20, 'Db4:4 | Bb3:3 -:1 | Bb3:4 | F3:3 -:1 | Ab3:4 | Gb3:2 Bb3:2 | F3:4 | E3:3 -:1', { vel: 0.6 });
  const horn = s.part('horn', { db: 1, pan: -0.08, wet: 0.48 });
  horn.line(4, '-:4 | F3:3 C3:1 | Db3:4 | Db3:3 -:1 | Eb3:4 | F3:3 -:1 | F3:4 | E3:3 -:1', { vel: 0.56 }).line(12, turned, { vel: 0.74 }).line(16, turned, { vel: 0.78 }).line(28, '-:4 | F3:3 C3:1 | Db3:4 | Db3:3 -:1 | Eb3:4 | F3:3 -:1 | F3:4 | E3:3 -:1', { vel: 0.6 }).line(36, turned, { vel: 0.82 }).line(40, turned, { vel: 0.84 });
  const low = s.part('basses', { db: -9, wet: 0.1 });
  for (const [bar, h, vel] of [[0, intro, 0.56], [4, a, 0.58], [12, claim, 0.64], [20, c, 0.52], [28, a, 0.62], [36, claim, 0.68]] as const) low.bass(bar, h, 'r:4', { lo: 'E1', vel });
  const choir = s.part('choir', { db: -6, wet: 0.54 });
  choir.pad(4, a, { lo: 'F3', hi: 'C5', vel: 0.42 }).pad(12, claim, { lo: 'Ab3', hi: 'F5', vel: 0.54 }).pad(20, c, { lo: 'F3', hi: 'C5', vel: 0.5 }).pad(36, claim, { lo: 'Ab3', hi: 'F5', vel: 0.62 });
  s.part('timpani', { db: -7, wet: 0.26 }).figure(4, a, '0X . . 0 . . 0 . . 0 . 0', { unit: third, bass: 'F2', lo: 'F2', hi: 'F3', voices: 1, vel: 0.52 }).figure(12, claim, '0X . . 0 . . 0 . . 0 . 0', { unit: third, bass: 'F2', lo: 'F2', hi: 'F3', voices: 1, vel: 0.56 }).figure(28, a, '0X . . 0 . . 0 . . 0 . 0', { unit: third, bass: 'F2', lo: 'F2', hi: 'F3', voices: 1, vel: 0.56 }).figure(36, claim, '0X . . 0 . . 0 . . 0 . 0', { unit: third, bass: 'F2', lo: 'F2', hi: 'F3', voices: 1, vel: 0.6 });
  s.part('taiko', { db: -9, wet: 0.2 }).hits(0, 20, 'X.....x..o..|X.....x..o.o').hits(28, 16, 'X..o..x..o..|X.....x.ox.o');
  s.part('gran', { db: -9, wet: 0.34 }).hits(20, 8, 'x..........o|x...........');

  s.part('taiko', { db: -11.8, pan: 0.18, wet: 0.22, layer: 1 }).hits(0, 44, '..o.xo..o.xo');
  s.part('snare', { db: -15, pan: -0.16, wet: 0.28, layer: 1 }).hits(0, 44, '...x..,..x..|...x..,..x,o');
  s.part('anvil', { db: -20, pan: 0.36, wet: 0.44, layer: 1 }).hits(0, 44, '.........o..|............');
  const shake = s.part('tremolo', { db: -12.5, wet: 0.34, layer: 1 });
  for (const [bar, h] of [[0, intro], [4, a], [12, claim], [20, c], [28, a], [36, claim]] as const) shake.pad(bar, h, { lo: 'Ab3', hi: 'E5', vel: 0.56 });
  const voice = s.part('voice', { db: -0.8, pan: 0.02, wet: 0.62, layer: 2 });
  voice.line(12, yours, { vel: 0.74, shift: 12 }).line(16, yours, { vel: 0.76, shift: 12 }).line(20, 'F5:4 | Db5:3 -:1 | Bb4:4 | F5:3 -:1 | Ab4:2 Db5:2 | Gb5:2 Eb5:2 | F5:4 | E5:3 -:1', { vel: 0.66 }).line(36, yours, { vel: 0.78, shift: 12 }).line(40, yours, { vel: 0.8, shift: 12 });
  const violin = s.part('violin', { db: -2.8, pan: 0.2, wet: 0.48, layer: 2 });
  violin.line(4, lead, { vel: 0.62, shift: 12 }).line(12, yours, { vel: 0.66, shift: 12 }).line(16, yours, { vel: 0.68, shift: 12 }).line(28, lead, { vel: 0.66, shift: 12 }).line(36, yours, { vel: 0.7, shift: 12 }).line(40, yours, { vel: 0.72, shift: 12 });
  const upper = s.part('pizz', { db: -8, pan: 0.26, wet: 0.36, sway: 0.1, layer: 2 });
  for (const [bar, h] of [[4, a], [12, claim], [28, a], [36, claim]] as const) upper.figure(bar, h, '2 1 0 2 1 0 2 1 0 2 1 0', { unit: third, lo: 'Ab3', hi: 'E5', voices: 3, vel: 0.52 });
  return s.compile('boss_theme_wrath', 44);
}

/** The road to the Throne, chapters 13 and 14. C minor and its flat second; a bell keeps the count of the dead. */
export function throneRoad(): Track {
  const s = new Song({ bpm: 118, meter: 4, space: 'nave', trim: -2.5, cues: [0, 20, 36], breathe: [4, 0.03] });
  const intro = s.harmony('Cm | Cm | Db/C | Cm');
  const a = s.harmony('Cm | Db/C | Cm | Bbm7 | Cm | Db^7 | G7b9 | Cm');
  const claim = s.harmony('Cm:2 Ab:2 | Bb:2 G7/F:2 | G7/F:1 G7:1 Ab^7:2 | Db^7 | Cm:2 Ab:2 | Bb:2 G7/F:2 | G7/F:1 G7:1 Ab^7:2 | G7');
  const c = s.harmony('Fm7 | Fm7 | Db^7 | Db^7 | Ab/C | Bbm7 | G7sus4 | G7');
  const lead = 'G3:2 Eb3:2 | F3:2 Db3:1.5 -:.5 | Eb3:2 G3:2 | F3:2 Db3:1.5 -:.5 | G3:2 C4:2 | Ab3:2 F3:2 | F3:2 D3:2 | C3:3 -:1';
  const turned = 'C4:1.5 Ab3:.5 Bb3:1 F3:1 | _:1 G3:1 C4:2';

  const engine = s.part('piano', { db: -3, pan: -0.1, wet: 0.3, release: 0.16, bright: 0.6, sway: 0.1, loose: 0.014 });
  const run = { lo: 'G1', vel: 0.62 };
  const feet = 'r:.5 r:.5 -:.5 r:.5 r:.5 r:.25 r:.25 r:.5 -:.5';
  engine.bass(0, intro, feet, { ...run, vel: 0.52 }).bass(4, a, feet, run).bass(12, claim, 'r:.5 r:.5 r:.5 r:.5', run).bass(20, a, feet, { ...run, vel: 0.66 }).bass(36, claim, 'r:.5 r:.5 r:.5 r:.5', { ...run, vel: 0.7 }).bass(44, a, feet, { ...run, vel: 0.72 });
  const organ = s.part('organ', { db: -9, wet: 0.44 });
  organ.pad(12, claim, { lo: 'G3', hi: 'D5', vel: 0.5 }).pad(20, a, { lo: 'G3', hi: 'D5', vel: 0.46 }).pad(36, claim, { lo: 'G3', hi: 'D5', vel: 0.56 }).pad(44, a, { lo: 'G3', hi: 'D5', voices: 4, vel: 0.58 });
  const cello = s.part('cello', { db: 2, pan: 0.06, wet: 0.44 });
  cello.line(4, lead, { vel: 0.7 }).line(20, lead, { vel: 0.72 }).line(44, lead, { vel: 0.78 });
  cello.line(28, 'Ab3:4 | C4:3 -:1 | F3:4 | Ab3:3 -:1 | Eb3:4 | Db3:4 | C3:4 | B2:3 -:1', { vel: 0.56 });
  const horn = s.part('horn', { db: 1, pan: -0.08, wet: 0.56 });
  horn.line(12, `${turned} | -:4 | F3:2 Db3:1.5 -:.5 | ${turned} | -:4 | G3:3 -:1`, { vel: 0.72 });
  horn.line(36, `${turned} | -:4 | F3:2 Db3:1.5 -:.5 | ${turned} | -:4 | G3:3 -:1`, { vel: 0.78 });
  const voice = s.part('voice', { db: 1, pan: 0.03, wet: 0.62 });
  voice.line(28, 'C5:3 Ab4:1 | F4:3 -:1 | Ab4:2 F4:2 | C5:3 -:1 | C5:2 Eb5:2 | Db5:2 Bb4:2 | C5:4 | B4:3 -:1', { vel: 0.62 });
  voice.line(44, 'C5:1 Eb5:1 D5:1 G5:1 | _:1 F5:1 Db5:1.5 -:.5 | C5:2 G4:2 | Bb4:3 -:1 | C5:1 Eb5:1 D5:1 G5:1 | _:1 F5:1 C5:1.5 -:.5 | D5:2 B4:2 | C5:3 -:1', { vel: 0.68 });
  const violin = s.part('violin', { db: -1, pan: 0.2, wet: 0.52 });
  violin.line(20, 'G4:4 | Ab4:3 -:1 | G4:4 | Bb4:3 -:1 | Eb5:4 | C5:3 -:1 | B4:2 Ab4:2 | G4:3 -:1', { vel: 0.6 });
  const choir = s.part('choir', { db: -9, wet: 0.56 });
  choir.pad(28, c, { lo: 'F3', hi: 'C5', vel: 0.5 }).pad(36, claim, { lo: 'G3', hi: 'D5', vel: 0.56 });
  const low = s.part('basses', { db: -10, wet: 0.12 });
  for (const [bar, h, vel] of [[4, a, 0.52], [12, claim, 0.6], [20, a, 0.58], [28, c, 0.56], [36, claim, 0.64], [44, a, 0.66]] as const) low.bass(bar, h, 'r:4', { lo: 'F1', vel });
  s.part('bell', { db: -4, pan: 0.24, wet: 0.6 }).line(0, 'C4:4 | -:4 | -:4 | -:4 | C4:4 | -:4 | -:4 | -:4 | C4:4 | -:4 | -:4 | -:4 | C4:4', { vel: 0.5 }).line(20, 'C4:4 | -:4 | -:4 | -:4 | C4:4', { vel: 0.52 }).line(28, 'F3:4 | -:4 | -:4 | -:4 | Eb3:4', { vel: 0.5 }).line(36, 'C4:4 | -:4 | -:4 | -:4 | C4:4 | -:4 | -:4 | -:4 | C4:4 | -:4 | -:4 | -:4 | C4:4', { vel: 0.56 });
  s.part('taiko', { db: -9, wet: 0.24 }).hits(0, 28, 'X.....o.x...x...|X.....o.x.x.o.x.').hits(36, 16, 'X..o..o.x...x...|X..o..o.x.x.o.xo');
  s.part('snare', { db: -16, pan: 0.12, wet: 0.34 }).hits(4, 24, '....x..,....x.,.').hits(36, 16, '....x..,....x.o,');
  s.part('gran', { db: -8, wet: 0.4 }).hits(28, 8, 'x.......o.......');
  s.part('tamtam', { db: -11, wet: 0.5 }).hits(0, 1, 'x...').hits(28, 1, 'x...').hits(36, 1, 'x...');
  return s.compile('combat_throne', 52);
}

/** The Throne itself. An organ for a dead god; the claim comes slow enough to walk under. */
export function throne(): Track {
  const s = new Song({ bpm: 80, meter: 4, space: 'nave', trim: -3, cues: [0, 20] });
  const intro = s.harmony('Cm | Cm | Db/C | Cm');
  const a = s.harmony('Cm | Cm | Db^7 | Db^7 | Ab/C | Db^7 | G7b9 | Cm');
  const claim = s.harmony('Cm:3 Ab:1 | Bb:2 G7/F:2 | G7/F:2 G7:2 | Ab^7 | Cm:3 Ab:1 | Bb:2 G7/F:2 | G7/F:2 G7:2 | Cm');
  const c = s.harmony('Ab^7 | Eb/G | Fm7 | Cm/Eb | Db^7 | Ab/C | G7sus4 | G7');
  const turned = 'C3:3 Ab2:1 | Bb2:2 F2:2 | _:2 G2:2 | C3:3 -:1';
  const yours = 'C5:3 Eb5:1 | D5:2 G5:2 | _:2 F5:2 | C5:3 -:1';
  const plan = [[4, a, 0.5], [12, claim, 0.58], [28, a, 0.56], [36, claim, 0.64]] as const;

  const organ = s.part('organ', { db: -4, wet: 0.5 });
  organ.pad(0, intro, { lo: 'G3', hi: 'Eb5', vel: 0.42 });
  const pedal = s.part('organ', { db: -7, wet: 0.3 });
  pedal.bass(0, intro, 'r:4', { lo: 'C2', vel: 0.5 });
  for (const [bar, h, vel] of plan) {
    organ.pad(bar, h, { lo: 'G3', hi: 'Eb5', voices: 4, vel });
    pedal.bass(bar, h, 'r:4', { lo: 'C2', vel });
  }
  const horn = s.part('horn', { db: 2, pan: -0.06, wet: 0.44 });
  horn.line(4, 'C3:4 | _:2 G3:2 | Ab3:3 F3:1 | Db3:3 -:1 | Eb3:2 C3:2 | F3:2 Db3:2 | B2:4 | C3:3 -:1', { vel: 0.62 }).line(12, turned, { vel: 0.74 }).line(16, turned, { vel: 0.78 }).line(28, 'C3:4 | _:2 G3:2 | Ab3:3 F3:1 | Db3:3 -:1 | Eb3:2 C3:2 | F3:2 Db3:2 | B2:4 | C3:3 -:1', { vel: 0.68 }).line(36, turned, { vel: 0.82 }).line(40, turned, { vel: 0.86 });
  const low = s.part('basses', { db: -9, wet: 0.14 });
  for (const [bar, h, vel] of plan) low.bass(bar, h, 'r:1 r:1 r:1 r:1', { lo: 'F1', vel, hold: 0.9 });
  low.bass(20, c, 'r:4', { lo: 'F1', vel: 0.5 });
  s.part('bell', { db: -2, pan: 0.2, wet: 0.6 }).line(0, 'C4:4 | -:4 | -:4 | -:4 | C4:4 | -:4 | -:4 | -:4 | C4:4', { vel: 0.5 }).line(12, 'C4:4 | -:4 | -:4 | -:4 | C4:4 | -:4 | -:4 | C4:4', { vel: 0.58 }).line(28, 'C4:4 | -:4 | -:4 | -:4 | C4:4', { vel: 0.54 }).line(36, 'C4:4 | -:4 | -:4 | -:4 | C4:4 | -:4 | -:4 | C4:4', { vel: 0.62 });
  const cello = s.part('cello', { db: 1, pan: 0.1, wet: 0.46 });
  cello.line(20, 'C4:3 G3:1 | Bb3:3 -:1 | Ab3:2 C4:2 | G3:3 -:1 | F3:2 Ab3:2 | Eb4:3 C4:1 | C4:4 | B3:3 -:1', { vel: 0.64 });
  const alone = s.part('choir', { db: -8, wet: 0.6 });
  alone.pad(20, c, { lo: 'Eb3', hi: 'C5', vel: 0.48 });
  s.part('gran', { db: -5, wet: 0.4 }).hits(0, 20, 'x.........o.....').hits(20, 8, 'o...............').hits(28, 16, 'x.........o.....');
  s.part('taiko', { db: -9, wet: 0.3 }).hits(4, 16, '........x...o.o.').hits(28, 16, '........x...o.xo');
  s.part('tamtam', { db: -10, wet: 0.5 }).hits(0, 1, 'x...').hits(12, 1, 'x...').hits(36, 1, 'x...');

  const choir = s.part('choir', { db: -9.5, wet: 0.5, layer: 1 });
  choir.pad(0, intro, { lo: 'G3', hi: 'Eb5', vel: 0.5 });
  for (const [bar, h, vel] of plan) choir.pad(bar, h, { lo: 'G3', hi: 'Eb5', voices: 4, vel });
  s.part('taiko', { db: -12, pan: -0.14, wet: 0.28, layer: 1 }).hits(0, 44, 'X...o.o.x...o...|X...o.o.x...x.o.');
  s.part('snare', { db: -16, pan: 0.14, wet: 0.36, layer: 1 }).hits(0, 44, '....x.......x..,|....x..,....x,o,');

  const voice = s.part('voice', { db: -1.5, pan: 0.03, wet: 0.56, layer: 2 });
  voice.line(4, 'G4:4 | Eb4:3 -:1 | F4:4 | Ab4:3 -:1 | C5:4 | Ab4:3 -:1 | B4:2 Ab4:2 | G4:3 -:1', { vel: 0.62 }).line(12, yours, { vel: 0.74 }).line(16, yours, { vel: 0.78 }).line(20, 'Eb5:3 C5:1 | Bb4:3 -:1 | C5:2 Ab4:2 | Eb5:3 -:1 | F5:2 C5:2 | Eb5:3 C5:1 | C5:4 | B4:3 -:1', { vel: 0.66 }).line(28, 'G4:4 | Eb4:3 -:1 | F4:4 | Ab4:3 -:1 | C5:4 | Ab4:3 -:1 | B4:2 Ab4:2 | G4:3 -:1', { vel: 0.66 }).line(36, yours, { vel: 0.8 }).line(40, yours, { vel: 0.84 });
  const violin = s.part('violin', { db: -7, pan: 0.2, wet: 0.44, layer: 2 });
  violin.line(12, yours, { vel: 0.66 }).line(16, yours, { vel: 0.7 }).line(36, yours, { vel: 0.74 }).line(40, yours, { vel: 0.78 });
  const engine = s.part('piano', { db: -9, pan: -0.16, wet: 0.4, sway: 0.1, layer: 2 });
  for (const [bar, h, vel] of plan) engine.figure(bar, h, '0 1 2 1 3 1 2 1', { unit: 0.5, bass: 'C2', lo: 'Eb3', hi: 'C5', voices: 3, vel });
  return s.compile('boss_throne', 44);
}
