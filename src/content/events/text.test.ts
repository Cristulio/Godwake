import { describe, it, expect } from 'vitest';
import { listEvents } from './index';
import esEvents from '../../i18n/locales/es/events.json';

interface Line {
  where: string;
  text: string;
}

const ENGLISH: Line[] = listEvents().flatMap((ev) => [
  { where: `${ev.id}.title`, text: ev.title },
  { where: `${ev.id}.flavor`, text: ev.flavor },
  ...ev.choices.flatMap((c) => {
    const at = `${ev.id}.choice.${c.id}`;
    const lines = [
      { where: `${at}.label`, text: c.label },
      { where: `${at}.hint`, text: c.hint ?? '' },
    ];
    if ('resolution' in c.outcome) lines.push({ where: `${at}.resolution`, text: c.outcome.resolution });
    if (c.failureOutcome && 'resolution' in c.failureOutcome) {
      lines.push({ where: `${at}.failureResolution`, text: c.failureOutcome.resolution });
    }
    return lines;
  }),
]);

const SPANISH: Line[] = Object.entries(esEvents).flatMap(([id, row]) =>
  Object.entries(row).map(([field, text]) => ({ where: `${id}.${field}`, text })),
);

const MAX_LENGTH: Record<string, number> = {
  title: 45,
  flavor: 200,
  label: 45,
  hint: 90,
  resolution: 160,
  failureResolution: 160,
};

const RETIRED_NAMES =
  /Oghma|Yhaunn|East Wind|Viento del Este|Kuo-?Toa|Abishai|Rillifane|Nizidramanii|Harpers|Tresendar|Waukeen|Eilistraee|Irenicus|Bodhi|Bhaal/i;

for (const [language, lines] of [
  ['English', ENGLISH],
  ['Spanish', SPANISH],
] as const) {
  describe(`event text, ${language}`, () => {
    const breaking = (rule: (line: Line) => boolean) => lines.filter(rule).map((l) => `${l.where}: ${l.text}`);

    it('fits its place on the screen', () => {
      expect(
        breaking((l) => l.text.length === 0 || l.text.length > MAX_LENGTH[l.where.split('.').at(-1)!]),
      ).toEqual([]);
    });

    it('no label repeats the check chip in brackets', () => {
      expect(breaking((l) => /[[\]]/.test(l.text))).toEqual([]);
    });

    it('no long dashes, no retired names', () => {
      expect(breaking((l) => /[\u2013\u2014]/.test(l.text) || RETIRED_NAMES.test(l.text))).toEqual([]);
    });

    it('no two options of an event read the same', () => {
      const labels = lines.filter((l) => l.where.endsWith('.label'));
      const seen = labels.map((l) => `${l.where.split('.')[0]}: ${l.text}`);
      expect(seen.length).toBe(new Set(seen).size);
    });
  });
}
