import { describe, it, expect } from 'vitest';
import * as ch11 from './chapter11Pools';
import * as ch12 from './chapter12Pools';
import * as ch13 from './chapter13Pools';
import * as ch14 from './chapter14Pools';
import { ASCENDANT_ELITE_POOL } from './ascensionElitePool';
import { CURSED_GROUND_DECAY_TURNS, DUNGEON_TWISTS } from './twists';
import es11 from '../../i18n/locales/es/rooms11.json';
import es12 from '../../i18n/locales/es/rooms12.json';
import es13 from '../../i18n/locales/es/rooms13.json';
import es14 from '../../i18n/locales/es/rooms14.json';
import esAscension from '../../i18n/locales/es/roomsAscension.json';
import esBossIntel from '../../i18n/locales/es/bossIntel.json';
import esTwists from '../../i18n/locales/es/twists.json';

interface Text {
  title: string;
  flavorText: string;
}
type Overlay = Record<string, string>;

const pools = (m: typeof ch11 | typeof ch12 | typeof ch13 | typeof ch14): Text[] => [
  ...m.WARMUP_POOL,
  ...m.EARLY_MID_POOL,
  ...m.MID_POOL,
  ...m.ELITE_POOL,
];
const quiet = (f: { shrines: Text[]; rests: Text[]; shop: Text; boss: Text }): Text[] => [
  ...f.shrines,
  ...f.rests,
  f.shop,
  f.boss,
];

const SETS: Array<[string, Text[], Overlay]> = [
  ['chapter 11', [...pools(ch11), ...quiet(ch11.CHAPTER11_FLAVOR)], es11],
  ['chapter 12', [...pools(ch12), ...quiet(ch12.CHAPTER12_FLAVOR)], es12],
  ['chapter 13', [...pools(ch13), ...quiet(ch13.CHAPTER13_FLAVOR)], es13],
  ['chapter 14', [...pools(ch14), ...quiet(ch14.CHAPTER14_FLAVOR)], es14],
  ['ascension elites', ASCENDANT_ELITE_POOL, esAscension],
];

const INTEL = [
  ch11.CHAPTER11_BOSS_INTEL,
  ch12.CHAPTER12_BOSS_INTEL,
  ch13.CHAPTER13_BOSS_INTEL,
  ch14.CHAPTER14_BOSS_INTEL,
];

const CAPTION_MAX = 170;
const DASHES = /[—–]/;
const words = (s: string) => s.split(/\s+/).length;

describe.each(SETS)('%s room text', (_, rooms, es) => {
  it('is short, free of dashes and translated', () => {
    for (const { title, flavorText } of rooms) {
      expect(words(title), title).toBeLessThanOrEqual(4);
      expect(flavorText.length, flavorText).toBeLessThanOrEqual(CAPTION_MAX);
      expect(es[title], title).toBeTruthy();
      expect(es[flavorText], flavorText).toBeTruthy();
      expect(words(es[title]), es[title]).toBeLessThanOrEqual(5);
      expect(es[flavorText].length, es[flavorText]).toBeLessThanOrEqual(CAPTION_MAX);
      expect(`${title}${flavorText}${es[title]}${es[flavorText]}`).not.toMatch(DASHES);
    }
  });

  it('never repeats a title or a caption', () => {
    expect(new Set(rooms.map((r) => r.title)).size).toBe(rooms.length);
    expect(new Set(rooms.map((r) => r.flavorText)).size).toBe(rooms.length);
  });
});

describe('late boss intel text', () => {
  it.each(INTEL.map((c) => [c.bossDefId, c] as const))('%s: short and free of dashes in both languages', (id, card) => {
    const es = (esBossIntel as Record<string, Overlay>)[id];
    expect(words(card.roomTitle)).toBeLessThanOrEqual(4);
    expect(card.roomFlavor.length).toBeLessThanOrEqual(CAPTION_MAX);
    expect(es.roomFlavor.length).toBeLessThanOrEqual(CAPTION_MAX);
    const all = [card.roomTitle, card.roomFlavor, card.weakSpotResolution, card.battlePlanResolution, card.walkPastResolution, ...Object.values(es)];
    for (const text of all) expect(text).not.toMatch(DASHES);
  });
});

describe('dungeon twist text says what the twist does', () => {
  const es = esTwists as Record<string, Overlay>;

  it.each(DUNGEON_TWISTS.map((t) => [t.id, t] as const))('%s', (id, twist) => {
    const { effect } = twist;
    for (const text of [twist.telegraph, es[id].telegraph]) {
      expect(text.length).toBeLessThanOrEqual(90);
      expect(text).not.toMatch(DASHES);
      if (effect.enemyDamageBonus) expect(text).toContain(`+${effect.enemyDamageBonus}`);
      if (effect.cursedGroundChipPct) expect(text).toContain(`${effect.cursedGroundChipPct * 100}%`);
    }
  });

  it('cursed ground spends itself within five turns at any HP', () => {
    const pct = DUNGEON_TWISTS.find((t) => t.id === 'cursed-ground')!.effect.cursedGroundChipPct!;
    for (let maxHp = 1; maxHp <= 1000; maxHp++) {
      const opening = Math.max(1, Math.round(maxHp * pct));
      const decay = Math.max(1, Math.round(opening / CURSED_GROUND_DECAY_TURNS));
      expect(Math.ceil(opening / decay)).toBeLessThanOrEqual(5);
    }
  });
});
