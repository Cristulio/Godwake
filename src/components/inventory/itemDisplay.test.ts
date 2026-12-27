import { afterEach, describe, it, expect } from 'vitest';
import { baseStatLine, enhancementLine, itemTypeLabel, localizedAffixEffect, localizedItemName } from './itemDisplay';
import { getItem, listAffixes, listItems } from '../../content/items';
import { getSetPiece } from '../../content/sets';
import { slotForItem } from '../../engine/character/equip';
import { TWO_HANDED_AFFIX_SCALE, scaleAffixMagnitude } from '../../engine/items/twoHandedPremium';
import { useSettingsStore } from '../../stores/settingsStore';
import type { ItemRef } from '../../schemas/item';
import esItems from '../../i18n/locales/es/items.json';

const speak = (locale: 'en' | 'es') => useSettingsStore.getState().setLocale(locale);
afterEach(() => speak('en'));

function rolled(itemId: string, affixes: string[], enhancement = 0): ItemRef {
  return { itemId, rolled: { baseId: itemId, rarity: 'blue', affixes, enhancement, name: 'baked' } };
}

const standalone = (n: number) => new RegExp(`(?<!\\d)${n}(?!\\d)`);

describe('baseStatLine', () => {
  it('reads a weapon base damage (shop rows are not "affixes only")', () => {
    expect(baseStatLine(getItem('shortbow'))).toMatch(/d\d/);
    expect(baseStatLine(getItem('longsword'))).toContain('slashing');
  });

  it('shows the accuracy and damage a weapon has built in', () => {
    expect(baseStatLine(getItem('shortbow'))).toContain('+2 to hit');
    expect(baseStatLine(getItem('longbow'))).toContain('1d8+1');
    expect(baseStatLine(getItem('longsword'))).not.toContain('to hit');
  });

  it('shows an accessory by the slot it fills, with no "affixes only" tag', () => {
    const line = baseStatLine(getItem('bone-charm'));
    expect(line).toBe('Amulet');
    expect(line.toLowerCase()).not.toContain('affix');
  });
});

describe('itemTypeLabel', () => {
  it('names the slot/type an item fills', () => {
    expect(itemTypeLabel(getItem('iron-ring'))).toBe('Ring');
    expect(itemTypeLabel(getItem('bone-charm'))).toBe('Amulet');
    expect(itemTypeLabel(getItem('shortbow'))).toBe('Weapon');
    expect(itemTypeLabel(getItem('shield'))).toBe('Shield');
  });
});

describe.each(['en', 'es'] as const)('affix numbers on a two-hander (%s)', (locale) => {
  const numbered = listAffixes().flatMap((a) => {
    const values = Object.values(a.modifiers).filter((v) => typeof v === 'number');
    expect(values.length, `${a.id} has more than one number`).toBeLessThan(2);
    return values.map((base) => ({ id: a.id, base, crit: a.modifiers.critRangeBonus !== undefined }));
  });

  it.each(numbered)('$id shows $base, then the scaled number', ({ id, base, crit }) => {
    speak(locale);
    const plain = localizedAffixEffect(id);
    const scaled = scaleAffixMagnitude(base, TWO_HANDED_AFFIX_SCALE);
    const big = localizedAffixEffect(id, TWO_HANDED_AFFIX_SCALE);
    expect(plain).toMatch(standalone(base));
    expect(big).toMatch(standalone(scaled));
    expect(big).not.toBe(plain);
    if (crit) {
      expect(plain).toContain('19-20');
      expect(big).toContain('18-20');
    }
  });
});

describe('localizedAffixEffect', () => {
  it('leaves a text without numbers alone, and survives an unknown id', () => {
    expect(localizedAffixEffect('salamander', TWO_HANDED_AFFIX_SCALE)).toBe('Take half fire damage');
    expect(localizedAffixEffect('nope')).toBe('nope');
  });

  it('swaps the bonus, never the turn count', () => {
    expect(localizedAffixEffect('mending', TWO_HANDED_AFFIX_SCALE)).toBe(
      'Heal 6 HP at the start of your next 3 turns after you hurt an enemy',
    );
  });
});

describe('enhancementLine', () => {
  it('tells a caster that the weapon also feeds spells', () => {
    expect(enhancementLine(getItem('quarterstaff'), 2, 'wizard')).toMatch(/\+2 .*spell/);
    expect(enhancementLine(getItem('longsword'), 2, 'paladin')).toMatch(/spell damage/);
    expect(enhancementLine(getItem('quarterstaff'), 2, 'fighter')).not.toMatch(/spell/);
    expect(enhancementLine(getItem('chain-mail'), 1)).toBe('+1 AC');
    expect(enhancementLine(getItem('silk-robe'), 1)).toBeNull();
  });
});

describe('localizedItemName', () => {
  it('keeps the English order in English', () => {
    expect(localizedItemName(rolled('javelin', ['bloodletting', 'runic'], 1))).toBe('+1 Runic Javelin of Bloodletting');
  });

  it.each<[string, string[], number, string]>([
    ['javelin', ['bloodletting', 'runic'], 1, 'Jabalina rúnica de sangría +1'],
    ['greatsword', ['furious', 'mending'], 2, 'Mandoble furioso de restauración +2'],
    ['monk-paired-kama', ['keen'], 3, 'Kamas gemelas afiladas +3'],
    ['longsword', [], 1, 'Espada larga +1'],
    ['chain-mail', ['warded', 'salamander'], 0, 'Cota de malla blindada de la salamandra'],
    ['plate-armor', ['stalwart'], 1, 'Armadura de placas recia +1'],
    ['archmagus-vestments', ['arcane', 'archmage'], 0, 'Vestiduras de gran mago arcanas del archimago'],
    ['shield', ['pristine'], 2, 'Escudo inmaculado +2'],
    ['runed-orb', ['soulthirst'], 0, 'Orbe grabado bebealmas'],
    ['iron-helm', ['savage'], 0, 'Yelmo de hierro salvaje'],
    ['jade-amulet', ['vigorous', 'warding'], 0, 'Amuleto de jade vigoroso de resguardo'],
    ['silver-ring', ['leeching', 'predators'], 0, 'Anillo de plata sediento del depredador'],
    ['studded-girdle', ['unerring'], 0, 'Faja tachonada infalible'],
    ['soft-boots', ['savage', 'paired'], 0, 'Botas suaves salvajes del filo gemelo'],
  ])('builds the Spanish name of %s %j +%i', (itemId, affixes, enhancement, expected) => {
    speak('es');
    expect(localizedItemName(rolled(itemId, affixes, enhancement))).toBe(expected);
  });

  it('gives every wearable base a gender and every adjective its four forms', () => {
    const rows = esItems as Record<string, Record<string, string>>;
    for (const item of listItems()) {
      if (slotForItem(item.id) && !getSetPiece(item.id)) {
        expect(['m', 'f', 'mp', 'fp'], item.id).toContain(rows[item.id]?.gender);
      }
    }
    for (const affix of listAffixes().filter((a) => a.namePart.kind === 'prefix')) {
      for (const form of ['word', 'f', 'mp', 'fp']) expect(rows[affix.id][form], `${affix.id}.${form}`).toBeTruthy();
    }
  });

  it('never writes a Spanish name in Title Case', () => {
    const rows = esItems as Record<string, Record<string, string>>;
    const titled = Object.values(rows).filter((r) => r.name && r.name.slice(1) !== r.name.slice(1).toLowerCase());
    expect(titled.map((r) => r.name)).toEqual([]);
  });
});
