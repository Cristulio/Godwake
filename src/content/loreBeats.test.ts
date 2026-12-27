import { describe, it, expect } from 'vitest';
import { LORE_BEATS, chapterBeats, nextLoreBeat, type LoreBeatMeta } from './loreBeats';
import { BASE_GAME_CHAPTERS, TOTAL_CHAPTERS } from '../engine/delve/constants';

const meta = (over: Partial<LoreBeatMeta> = {}): LoreBeatMeta => ({
  delveCount: 0,
  chaptersCleared: 0,
  seenDialogueBeats: [],
  ...over,
});

/** Play one beat per run, as the store does, from run 1 up to `runs`. */
function playRuns(moment: 'descent' | 'first-win', runs: number, chaptersCleared = 0) {
  const seen: string[] = [];
  const heard: Record<number, string> = {};
  for (let delveCount = 1; delveCount <= runs; delveCount++) {
    const beat = nextLoreBeat(moment, meta({ delveCount, chaptersCleared, seenDialogueBeats: seen }));
    if (!beat) continue;
    heard[delveCount] = beat.id;
    seen.push(beat.id);
  }
  return heard;
}

describe('LORE_BEATS', () => {
  it('has unique ids and short texts', () => {
    expect(new Set(LORE_BEATS.map((b) => b.id)).size).toBe(LORE_BEATS.length);
    for (const b of LORE_BEATS) {
      expect(b.text.length, b.id).toBeGreaterThan(0);
      expect(b.text.length, b.id).toBeLessThan(360);
    }
  });

  it('gives every chapter beat a chapter, and no other beat one', () => {
    for (const b of LORE_BEATS) expect(b.chapter !== undefined, b.id).toBe(b.moment === 'chapter');
  });

  it('has something to say when each chapter up to the last falls', () => {
    for (let c = 1; c < TOTAL_CHAPTERS; c++) expect(chapterBeats(c, true, []), `chapter ${c}`).not.toHaveLength(0);
  });

  it('names Inara in her second whisper and Velnaris as Chapter 10 falls', () => {
    const reveals = LORE_BEATS.filter((b) => b.reveals);
    expect(reveals.map((b) => [b.reveals, b.speaker, b.minDelves, b.chapter])).toEqual([
      ['imoen', 'imoen', 2, undefined],
      ['irenicus', 'imoen', undefined, BASE_GAME_CHAPTERS - 1],
    ]);
    expect(reveals[0].text).toContain('Inara');
    expect(reveals[1].text).toContain('Velnaris');
  });

  it('never says Velnaris or Maevra before the player can have met them', () => {
    const early = LORE_BEATS.filter((b) => (b.chapter ?? b.minChapters ?? 0) < BASE_GAME_CHAPTERS - 1);
    for (const b of early) expect(b.text, b.id).not.toMatch(/Velnaris|Maevra/);
  });
});

describe('nextLoreBeat', () => {
  it('is silent before the first run', () => {
    expect(nextLoreBeat('descent', meta())).toBeNull();
    expect(nextLoreBeat('first-win', meta())).toBeNull();
  });

  it('opens with Velnaris on the way down and Inara after the first fight, one beat a run', () => {
    expect(playRuns('descent', 20)).toEqual({
      1: 'lore-01-the-cage-held',
      2: 'lore-03-he-took-the-strength',
      4: 'lore-06-a-vein-of-god',
      7: 'lore-07-the-repetition',
      12: 'lore-31-three-hundred-years',
      18: 'lore-32-plays-with-her-food',
    });
    expect(playRuns('first-win', 20)).toEqual({
      1: 'lore-02-not-alone',
      2: 'lore-05-imoen-names-herself',
      4: 'lore-04-the-glass-cell',
      8: 'lore-10-the-kid-is-still-in-there',
      14: 'lore-33-too-much-pepper',
      20: 'lore-13-dont-spend-it-all',
    });
  });

  it('tells you why the wheel put Velnaris back on the very next run, even if older beats are waiting', () => {
    const m = meta({ delveCount: 5, chaptersCleared: BASE_GAME_CHAPTERS, seenDialogueBeats: ['lore-01-the-cage-held'] });
    expect(nextLoreBeat('descent', m)?.id).toBe('lore-27-the-voice-is-gone');
  });

  it('strands nothing: every run beat still plays however fast the chapters fell', () => {
    const heard = Object.values(playRuns('descent', 100, TOTAL_CHAPTERS));
    expect(heard.sort()).toEqual(LORE_BEATS.filter((b) => b.moment === 'descent').map((b) => b.id).sort());
  });
});

describe('chapterBeats', () => {
  it('plays a chapter once, in order', () => {
    const ids = chapterBeats(9, true, []).map((b) => b.id);
    expect(ids).toEqual(['lore-22-no-seam', 'lore-42-one-bag']);
    expect(chapterBeats(9, true, ids)).toEqual([]);
  });

  it('keeps Maevra out of the way when the run ends with Velnaris', () => {
    expect(chapterBeats(BASE_GAME_CHAPTERS, false, []).map((b) => b.speaker)).toEqual(['irenicus']);
    expect(chapterBeats(BASE_GAME_CHAPTERS, true, []).map((b) => b.speaker)).toEqual(['irenicus', 'melissan']);
  });
});
