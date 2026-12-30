import { afterEach, describe, expect, it } from 'vitest';
import en from '../../i18n/locales/en/powers.json';
import es from '../../i18n/locales/es/powers.json';
import { getLocalized } from '../../i18n';
import { canEquip, equipDenialReason, equipItem, hasShieldEquipped } from '../../engine/character/equip';
import { computeAC } from '../../engine/character/derived';
import { hasPower, setPiecesWorn, SLOT_OF, wearsPowers } from '../../engine/items/worn';
import { makeHero } from '../../test/fight';
import { dress, wholeSet } from '../../test/powers';
import type { Character } from '../../types/character';
import { RELIC_KINDS, relicKind } from '../relicPowers';
import { useSettingsStore } from '../../stores/settingsStore';
import { getItem, listItems } from '.';
import { POWER_GEAR, POWER_SETS, type Place } from './powers';

const gear = [...POWER_GEAR.values()];
const relics = Object.values(RELIC_KINDS).flat();
const sets = Object.keys(POWER_SETS);
const rows = { en: en as Record<string, Record<string, string>>, es: es as Record<string, Record<string, string>> };

function putOn(hero: Character, id: string): Character {
  return equipItem({ ...hero, inventory: [...hero.inventory, { itemId: id }] }, hero.inventory.length);
}

describe('the gear with powers', () => {
  it('is 45 items, 18 relics and 9 sets of three', () => {
    const count = (place: Place) => gear.filter((g) => g.power && g.place === place).length;
    expect([count('weapon'), count('off'), count('head'), count('body'), count('boots')]).toEqual([17, 8, 7, 7, 6]);
    expect(Object.values(RELIC_KINDS).map((r) => r.length)).toEqual([6, 6, 6]);
    expect(relicKind('serpent-fang-ring')).toBe('road');
    expect(gear.filter((g) => g.set)).toHaveLength(27);
    expect(new Set(Object.values(POWER_SETS).map((s) => s.hero)).size).toBe(9);
  });

  it('can be looked up like any item, and no shop or chest knows of it yet', () => {
    const known = new Set(listItems().map((i) => i.id));
    for (const { item } of gear) {
      expect(getItem(item.id)).toBe(item);
      expect(known.has(item.id)).toBe(false);
    }
  });

  it('has a plain number on every piece', () => {
    for (const { item, place } of gear) {
      if (item.kind === 'weapon') expect((item.damageMod ?? 0) + (item.attackMod ?? 0)).toBeGreaterThan(0);
      else if (item.kind === 'armor' || item.kind === 'accessory') expect(item.baseAC).toBeGreaterThanOrEqual(place === 'off' ? 0 : 1);
      else throw new Error(`${item.id} is a ${item.kind}`);
    }
  });
});

describe('its texts', () => {
  afterEach(() => useSettingsStore.setState({ locale: 'en' }));
  const ids = [...gear.map((g) => g.item.id), ...relics, ...sets].sort();

  it.each(['en', 'es'] as const)('has one row for each thing in %s', (locale) => {
    expect(Object.keys(rows[locale]).sort()).toEqual(ids);
    for (const { item, power } of gear) expect(Object.keys(rows[locale][item.id])).toEqual(power ? ['name', 'power', 'flavor'] : ['name']);
    for (const id of relics) expect(Object.keys(rows[locale][id])).toEqual(['name', 'power']);
    for (const id of sets) expect(Object.keys(rows[locale][id])).toEqual(['name', 'two', 'three']);
  });

  it('names the items as the registry does', () => {
    for (const { item } of gear) expect(rows.en[item.id].name).toBe(item.name);
    useSettingsStore.setState({ locale: 'es' });
    expect(getLocalized('items', 'headsman', 'name', 'Headsman')).toBe('Verdugo');
    expect(getLocalized('items', 'wolfpack-kit-boots', 'name', 'Wolfpack Boots')).toBe('Botas de la jauría');
  });

  it('gives the same numbers in both languages', () => {
    const numbers = (text = '') => [...new Set(text.match(/\d+/g))].sort();
    for (const id of ids) {
      for (const field of ['power', 'two', 'three']) expect([id, field, numbers(rows.es[id][field])]).toEqual([id, field, numbers(rows.en[id][field])]);
    }
  });

  it('has no long dashes', () => {
    expect(JSON.stringify(rows)).not.toMatch(/[—–]/);
  });
});

describe('wearing it', () => {
  it('goes to its place, for its heroes and nobody else', () => {
    for (const { item, place, heroes } of gear) {
      for (const classId of ['fighter', 'barbarian', 'rogue', 'paladin', 'ranger', 'monk', 'wizard', 'druid', 'bard'] as const) {
        const hero = makeHero(classId, 1);
        expect([item.id, classId, canEquip(hero, item.id)]).toEqual([item.id, classId, heroes.includes(classId)]);
        if (!heroes.includes(classId)) expect(equipDenialReason(hero, item.id)).toBeTruthy();
        else expect(putOn(hero, item.id).equipped[SLOT_OF[place]]?.itemId).toBe(item.id);
      }
    }
  });

  it('asks for a sword before the shield, and for both hands for a great axe', () => {
    const paladin = putOn(putOn(makeHero('paladin', 5), 'old-grudge'), 'low-door');
    expect(hasShieldEquipped(paladin)).toBe(true);
    const axe = putOn(paladin, 'the-patient-man');
    expect(axe.equipped.offHand).toBeFalsy();
    expect(hasPower(axe, 'low-door')).toBe(false);
  });

  it('keeps a bow in both hands with a quiver, a bell or a charm', () => {
    for (const id of ['hollow-quiver', 'small-bell', 'crows-foot']) {
      const ranger = putOn(putOn(makeHero('ranger', 5), 'two-birds'), id);
      expect([ranger.equipped.mainHand?.itemId, ranger.equipped.offHand?.itemId]).toEqual(['two-birds', id]);
    }
  });

  it('counts the pieces of a set', () => {
    const rogue = dress(makeHero('rogue', 3), ...wholeSet('nightveil-garb', 2));
    expect(setPiecesWorn(rogue, 'nightveil-garb')).toBe(2);
    expect([hasPower(rogue, 'nightveil-garb-2'), hasPower(rogue, 'nightveil-garb-3')]).toEqual([true, false]);
    expect(hasPower(dress(rogue, 'nightveil-garb-boots'), 'nightveil-garb-3')).toBe(true);
    expect(wearsPowers(makeHero('rogue', 3))).toBe(false);
  });

  it('fits a coat to who wears it', () => {
    const inCoat = (classId: Parameters<typeof makeHero>[0]) => computeAC(putOn(makeHero(classId, 1), 'briar-coat')) - computeAC({ ...makeHero(classId, 1), equipped: { ...makeHero(classId, 1).equipped, armor: null } });
    for (const classId of ['monk', 'barbarian'] as const) expect(inCoat(classId)).toBe(0);
    expect(inCoat('fighter')).toBeGreaterThan(0);
  });
});
