import { describe, it, expect } from 'vitest';
import * as ch6 from './chapter6Pools';
import * as ch7 from './chapter7Pools';
import * as ch8 from './chapter8Pools';
import * as ch9 from './chapter9Pools';
import * as ch10 from './chapter10Pools';
import es6 from '../../i18n/locales/es/rooms6.json';
import es7 from '../../i18n/locales/es/rooms7.json';
import es8 from '../../i18n/locales/es/rooms8.json';
import es9 from '../../i18n/locales/es/rooms9.json';
import es10 from '../../i18n/locales/es/rooms10.json';

const CHAPTERS = [
  { n: 6, pools: ch6, flavor: ch6.CHAPTER6_FLAVOR, es: es6 as Record<string, string> },
  { n: 7, pools: ch7, flavor: ch7.CHAPTER7_FLAVOR, es: es7 as Record<string, string> },
  { n: 8, pools: ch8, flavor: ch8.CHAPTER8_FLAVOR, es: es8 as Record<string, string> },
  { n: 9, pools: ch9, flavor: ch9.CHAPTER9_FLAVOR, es: es9 as Record<string, string> },
  { n: 10, pools: ch10, flavor: ch10.CHAPTER10_FLAVOR, es: es10 as Record<string, string> },
];

const words = (s: string) => s.split(/\s+/).length;

describe('room text of chapters 6 to 10', () => {
  for (const { n, pools, flavor, es } of CHAPTERS) {
    const rooms = [
      ...pools.WARMUP_POOL,
      ...pools.EARLY_MID_POOL,
      ...pools.MID_POOL,
      ...pools.ELITE_POOL,
      ...flavor.shrines,
      ...flavor.rests,
      flavor.shop,
      flavor.boss,
    ];

    it(`chapter ${n}: every room has its own title and caption, in both languages`, () => {
      for (const field of ['title', 'flavorText'] as const) {
        const en = rooms.map((r) => r[field]);
        expect(new Set(en).size).toBe(en.length);
        expect(new Set(en.map((s) => es[s])).size).toBe(en.length);
      }
      for (const r of rooms) expect(es[r.flavorText], r.title).not.toBe(r.flavorText);
    });

    it(`chapter ${n}: titles and captions fit their space`, () => {
      for (const r of rooms) {
        expect(words(r.title), r.title).toBeLessThanOrEqual(4);
        expect(words(es[r.title]), es[r.title]).toBeLessThanOrEqual(5);
        expect(r.flavorText.length, r.flavorText).toBeLessThanOrEqual(130);
        expect(es[r.flavorText].length, es[r.flavorText]).toBeLessThanOrEqual(130);
        expect([r.title, r.flavorText, es[r.title], es[r.flavorText]].join(' ')).not.toMatch(/[—–]/);
      }
    });
  }
});
