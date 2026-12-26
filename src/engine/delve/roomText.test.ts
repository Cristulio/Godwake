import { describe, it, expect } from 'vitest';
import { createGodwakeDelve } from './createDelve';

const overlays = import.meta.glob<{ default: Record<string, string> }>('../../i18n/locales/es/rooms*.json', { eager: true });
const spanish = (chapter: number) => overlays[`../../i18n/locales/es/rooms${chapter}.json`].default;

const CHAPTERS = [1, 2, 3, 4, 5];
const TITLE_WORDS = 4;
const CAPTION_CHARS = 170;

/** Caption by title, for every room of a chapter that isn't an event. */
const rooms = new Map<number, Map<string, Set<string>>>(CHAPTERS.map((ch) => [ch, new Map()]));
for (let seed = 1; seed <= 300; seed++) {
  for (const room of createGodwakeDelve({ seed }).rooms) {
    const byTitle = rooms.get(room.chapter ?? 0);
    if (!byTitle || room.kind === 'event') continue;
    byTitle.set(room.title, (byTitle.get(room.title) ?? new Set()).add(room.flavorText));
  }
}

describe.each(CHAPTERS)('room text of chapter %i', (ch) => {
  const byTitle = rooms.get(ch)!;
  const titles = [...byTitle.keys()];
  const captions = [...byTitle.values()].flatMap((set) => [...set]);
  const es = spanish(ch);

  it('gives every room its own title', () => {
    expect([...byTitle].filter(([, set]) => set.size > 1).map(([title]) => title)).toEqual([]);
    expect(new Set(titles.map((s) => es[s])).size).toBe(titles.length);
  });

  it('fits the space it is shown in', () => {
    expect(titles.filter((s) => s.split(' ').length > TITLE_WORDS)).toEqual([]);
    expect(captions.flatMap((s) => [s, es[s]]).filter((s) => s.length > CAPTION_CHARS)).toEqual([]);
  });

  it('uses no dashes as pauses', () => {
    expect([...titles, ...captions].flatMap((s) => [s, es[s]]).filter((s) => /[\u2013\u2014]/.test(s))).toEqual([]);
  });
});
