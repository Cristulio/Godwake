import { describe, it, expect } from 'vitest';
import { ACHIEVEMENTS } from './achievements';
import { BOSS_INTEL_CARDS } from './bossIntel';
import { LORE_BEATS } from './loreBeats';
import { SOUL_VOICE_LINES } from './soulVoice';
import enScenes from '../i18n/locales/en/scenes.json';
import enScreens from '../i18n/locales/en/screens.json';
import esAchievements from '../i18n/locales/es/achievements.json';
import esBossIntel from '../i18n/locales/es/bossIntel.json';
import esLore from '../i18n/locales/es/lore.json';
import esScenes from '../i18n/locales/es/scenes.json';
import esScreens from '../i18n/locales/es/screens.json';
import esSoulVoice from '../i18n/locales/es/soulVoice.json';

const strings = (value: unknown): string[] =>
  typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];

const EN = strings([
  SOUL_VOICE_LINES,
  LORE_BEATS.map((b) => b.text),
  BOSS_INTEL_CARDS.map((c) => [c.roomTitle, c.roomFlavor, c.weakSpotResolution, c.battlePlanResolution, c.walkPastResolution]),
  ACHIEVEMENTS.map((a) => [a.name, a.description]),
  enScreens.intro,
  enScreens.ascension.intro,
  enScenes.reincarnation,
  enScenes.ending,
]);
const ES = strings([
  esSoulVoice,
  esLore,
  esBossIntel,
  esAchievements,
  esScreens.intro,
  esScreens.ascension.intro,
  esScenes.reincarnation,
  esScenes.ending,
]);

describe.each([
  ['English', EN],
  ['Spanish', ES],
])('story texts in %s', (_, texts) => {
  it('use no dashes as pauses, no ellipses, no fancy quotes and no emojis', () => {
    expect(texts.filter((s) => /[–—…«»“”\u{1F300}-\u{1FAFF}]|\.\.\./u.test(s))).toEqual([]);
  });

  it('use none of the names the game left behind', () => {
    const OLD = /tresendar|kuo-toa|abishai|rillifane|nizidramani|oghma|\bharper|athkatla|bhaal|irenicus|imoen|melissan|gorion|candlekeep|suldanessellar|spellhold|ust natha|menzoberranzan|elminster|baldur/i;
    expect(texts.filter((s) => OLD.test(s))).toEqual([]);
  });
});

describe('Spanish story texts', () => {
  it('speak to the player as "tú"', () => {
    expect(ES.filter((s) => /\b(vos|vosotros|vuestr[oa]s?|usted|ustedes|tenés|podés|querés|sos)\b/i.test(s))).toEqual([]);
  });
});
