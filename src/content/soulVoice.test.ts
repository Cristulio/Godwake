import { describe, it, expect } from 'vitest';
import { SOUL_VOICE_LINES, progressionTier, selectSoulVoiceLine, type SoulVoiceSpeaker, type TauntContext } from './soulVoice';
import { BASE_GAME_CHAPTERS, TOTAL_CHAPTERS } from '../engine/delve/constants';

/** Every (who, when) the game asks for a repeating line. Anything else in the pools could never play. */
function askedFor(): [SoulVoiceSpeaker, TauntContext, number][] {
  const asks: [SoulVoiceSpeaker, TauntContext, number][] = [];
  for (let c = 0; c <= TOTAL_CHAPTERS; c++) {
    asks.push(['irenicus', 'death', c], ['imoen', 'first-blood', c], ['imoen', 'rest', c]);
    if (c >= 1 && c <= BASE_GAME_CHAPTERS) asks.push(['irenicus', 'chapter-clear', c]);
    if (c >= BASE_GAME_CHAPTERS && c < TOTAL_CHAPTERS) asks.push(['melissan', 'chapter-clear', c]);
  }
  return asks;
}
const pick = ([speaker, context, c]: ReturnType<typeof askedFor>[number], seed: number) =>
  selectSoulVoiceLine(speaker, context, { chaptersCleared: c, clearedChapter: c, seed });

describe('progressionTier', () => {
  it('turns after the first clear, halfway down, and once Velnaris has died', () => {
    const tiers = Array.from({ length: TOTAL_CHAPTERS + 1 }, (_, c) => progressionTier(c));
    expect(tiers).toEqual(['early', ...Array(4).fill('mid'), ...Array(6).fill('late'), ...Array(4).fill('after')]);
  });
});

describe('selectSoulVoiceLine', () => {
  it('has a line for every moment the game asks for, and no list it never asks for', () => {
    const used = new Set<string>();
    for (const ask of askedFor()) {
      for (let seed = 0; seed < 1000; seed += 37) {
        const line = pick(ask, seed);
        expect(line.text, ask.join(' ')).toBeTruthy();
        expect(SOUL_VOICE_LINES[line.id][Number(line.field)]).toBe(line.text);
        used.add(line.id);
      }
    }
    expect([...used].sort()).toEqual(Object.keys(SOUL_VOICE_LINES).sort());
  });

  it('comments on the chapter that just fell, not on the furthest one', () => {
    const line = selectSoulVoiceLine('irenicus', 'chapter-clear', { chaptersCleared: 9, clearedChapter: 2, seed: 0 });
    expect(line.id).toBe('irenicus.clear.2');
  });

  it('gives the same line for the same seed', () => {
    const ask = askedFor()[0];
    expect(pick(ask, 7)).toEqual(pick(ask, 7));
  });
});

describe('SOUL_VOICE_LINES', () => {
  const all = Object.values(SOUL_VOICE_LINES).flat();

  it('never repeats a line', () => {
    expect(new Set(all).size).toBe(all.length);
  });

  it('keeps every line short', () => {
    for (const line of all) expect(line.length, line).toBeLessThanOrEqual(110);
  });

  it('gives the moments heard every life the most lines', () => {
    for (const [id, lines] of Object.entries(SOUL_VOICE_LINES)) {
      if (/death|first-blood|clear\.1$/.test(id)) expect(lines.length, id).toBeGreaterThanOrEqual(8);
      else expect(lines.length, id).toBeGreaterThanOrEqual(3);
    }
  });

  it('never counts your deaths, because these play on any life', () => {
    for (const line of Object.entries(SOUL_VOICE_LINES).filter(([id]) => /early|mid/.test(id)).flatMap(([, l]) => l)) {
      expect(line).not.toMatch(/\bagain\?|(second|third) time|another life/i);
    }
  });

  it('names nobody the player has not met', () => {
    for (const [id, lines] of Object.entries(SOUL_VOICE_LINES)) {
      if (id.startsWith('melissan')) continue;
      for (const line of lines) expect(line, id).not.toMatch(/Velnaris|Maevra/);
    }
  });
});
