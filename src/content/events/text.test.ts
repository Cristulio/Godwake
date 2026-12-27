import { describe, it, expect } from 'vitest';
import { listEvents } from './index';
import esEvents from '../../i18n/locales/es/events.json';
import type { EventEffect } from '../../schemas/event';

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
      { where: `${at}.resolution`, text: c.outcome.resolution },
    ];
    if (c.failureOutcome) {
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

describe('event hints say what the option does', () => {
  const spanish = esEvents as Record<string, Record<string, string>>;
  const gives: [name: string, en: RegExp, es: RegExp, does: (e: EventEffect) => boolean][] = [
    ['blessing', /blessing/i, /bendición/i, (e) => e.kind === 'grant_blessing' || e.kind === 'grant_blessing_id'],
    ['fight', /fight/i, /pelea/i, (e) => e.kind === 'spawn_ambush'],
    ['temporary HP', /temporary HP/i, /PG temporales/i, (e) => e.kind === 'temp_hp'],
    ['quirk', /quirk/i, /rareza/i, (e) => e.kind === 'grant_quirk_reroll'],
    ['a favour', /favour/i, /un favor/i, (e) => e.kind === 'bond' && e.as === 'friend'],
    ['a grudge', /grudge/i, /cuenta pendiente/i, (e) => e.kind === 'bond' && e.as === 'foe'],
    ['cheaper merchants', /cheaper/i, /más baratos/i, (e) => e.kind === 'shop_prices' && e.percent < 0],
    ['dearer merchants', /dearer/i, /más caros/i, (e) => e.kind === 'shop_prices' && e.percent > 0],
    ['+1 to hit', /\+1 to hit/i, /\+1 al ataque/i, (e) => e.kind === 'apply_attack_bonus_run' && e.amount === 1],
    ['+2 to hit', /\+2 to hit/i, /\+2 al ataque/i, (e) => e.kind === 'apply_attack_bonus_run' && e.amount === 2],
  ];

  for (const [name, en, es, does] of gives) {
    it(`mentions ${name} exactly when there is one, in both languages`, () => {
      for (const ev of listEvents()) {
        for (const c of ev.choices) {
          const effects = [c.outcome, c.failureOutcome].flatMap((o) => o?.effects ?? []);
          const expected = effects.some(does);
          const at = `${ev.id}/${c.id}`;
          expect(en.test(c.hint ?? ''), `${at}: ${c.hint}`).toBe(expected);
          const hint = spanish[ev.id][`choice.${c.id}.hint`];
          expect(es.test(hint), `${at}: ${hint}`).toBe(expected);
        }
      }
    });
  }
});
