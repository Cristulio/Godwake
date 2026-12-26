import { describe, it, expect } from 'vitest';
import type { AffixModifiers, Consumable } from '../../schemas/item';
import { listAffixes, listItems } from '.';
import { GEAR_SETS, SET_PIECES } from '../sets';
import { LEGENDARIES, RELIC_SLOTS, RELIC_SLOT_META } from '../legendaries';
import esItems from '../../i18n/locales/es/items.json';
import esSetGear from '../../i18n/locales/es/setGear.json';
import esLegendaries from '../../i18n/locales/es/legendaries.json';
import esRelicSlots from '../../i18n/locales/es/relicSlots.json';
import enEquip from '../../i18n/locales/en/equip.json';
import esEquip from '../../i18n/locales/es/equip.json';

type Rows = Record<string, Record<string, string>>;
const items = esItems as Rows;
const setGear = esSetGear as Rows;
const legendaries = esLegendaries as Rows;

/** What a rules line must name for each modifier: when it applies and what it touches. */
const SAYS: Record<keyof AffixModifiers, [en: RegExp, es: RegExp]> = {
  acBonus: [/AC/, /CA/],
  acBonusWhileFull: [/AC at full HP/, /CA con los PG al máximo/],
  acBonusWhileBloodied: [/AC at half HP or less/, /CA con la mitad de los PG o menos/],
  attackBonus: [/to weapon attack rolls/, /tiradas de ataque con armas/],
  damageBonus: [/weapon damage/, /daño con armas/],
  critRangeBonus: [/crit range \(\d+-20\)/, /rango de crítico \(\d+-20\)/],
  bleedDamage: [/bleed damage a turn for 3 turns on each weapon hit/, /sangrado por turno durante 3 turnos con cada golpe de arma/],
  lifestealPct: [/% of your weapon damage/, /% de tu daño con armas/],
  spellLifestealPct: [/% of your spell damage/, /% de tu daño con conjuros/],
  regenPerTurn: [/HP at the start of your next 3 turns after a weapon hit/, /PG al inicio de tus 3 turnos siguientes tras golpear con un arma/],
  tempHpPerCombat: [/temporary HP at the start of each fight/, /PG temporales al inicio de cada pelea/],
  spellDcBonus: [/spell save DC/, /CD de tus conjuros/],
  spellDamageBonus: [/spell damage/, /daño con conjuros/],
  spellAttackBonus: [/to spell attack rolls/, /tiradas de ataque con conjuros/],
  bonusSpellSlotsL1: [/to your level 1 spell slots/, /a tus espacios de conjuro de nivel 1/],
  rageDamageBonus: [/damage (while raging|with Rage)/, /daño (cuerpo a cuerpo en|con) Furia/],
  markDamageBonus: [/Hunter's Mark/, /Marca del cazador/],
  sneakDamageBonus: [/Sneak Attack/, /Ataque furtivo/],
  followupDamageBonus: [/damage on each attack after your first in a turn/, /daño en cada ataque después del primero del turno/],
  offHandDamageBonus: [/damage on off-hand hits/, /daño en los golpes de la mano secundaria/],
  resist: [/Take half (fire|cold|necrotic|poison|psychic) damage/, /la mitad del daño (de fuego|de frío|necrótico|de veneno|psíquico)/],
};
const RESIST_ES: Record<string, string> = { fire: 'de fuego', cold: 'de frío', necrotic: 'necrótico', poison: 'de veneno', psychic: 'psíquico' };

const lines: [id: string, modifiers: AffixModifiers, en: string, es: string][] = [
  ...listAffixes().map((a) => [a.id, a.modifiers, a.effect, items[a.id].effect] as [string, AffixModifiers, string, string]),
  ...SET_PIECES.map((p) => [p.id, p.effects, p.effectLine, setGear[p.id].effect] as [string, AffixModifiers, string, string]),
  ...GEAR_SETS.flatMap((s) =>
    s.bonuses.map((b) => [`${s.id} ${b.piecesRequired}`, b.bonuses, b.label, setGear[`${s.id}.bonus`][String(b.piecesRequired)]] as [string, AffixModifiers, string, string]),
  ),
  ...LEGENDARIES.map((l) => [l.id, l.effects, l.effect, legendaries[l.id].effect] as [string, AffixModifiers, string, string]),
];

describe('gear rules text matches its payload', () => {
  it.each(lines)('%s', (_id, modifiers, en, es) => {
    for (const [key, value] of Object.entries(modifiers) as [keyof AffixModifiers, number | string][]) {
      const [enSays, esSays] = SAYS[key];
      expect(en).toMatch(enSays);
      expect(es.toLowerCase()).toMatch(new RegExp(esSays.source, 'i'));
      if (typeof value === 'number') {
        for (const text of [en, es]) expect(text).toMatch(new RegExp(`(?<!\\d)${value}(?!\\d)`));
      } else {
        expect(en).toContain(value);
        expect(es).toContain(RESIST_ES[value]);
      }
      if (key === 'critRangeBonus') for (const text of [en, es]) expect(text).toContain(`${20 - Number(value)}-20`);
    }
  });

  it('a set bonus line opens with the pieces it needs', () => {
    for (const set of GEAR_SETS) {
      for (const { piecesRequired: n, label } of set.bonuses) {
        expect(label.startsWith(`${n} pieces: `), label).toBe(true);
        expect(setGear[`${set.id}.bonus`][String(n)].startsWith(`${n} piezas: `)).toBe(true);
      }
    }
  });
});

describe('consumable text matches its payload', () => {
  const consumables = listItems().filter((i): i is Consumable => i.kind === 'consumable');
  it.each(consumables.map((c) => [c.id, c] as const))('%s', (_id, c) => {
    const facts = [
      c.healDice,
      c.regenPerTurnDice,
      c.regenTurns,
      c.healPercent && `${c.healPercent}%`,
      c.tempHpPercent && `${c.tempHpPercent}%`,
      c.encounterDamageReduction,
      c.encounterAttackBonus && `+${c.encounterAttackBonus}`,
      c.encounterDamageBonus && `+${c.encounterDamageBonus}`,
    ].filter((f) => f !== undefined);
    for (const f of facts) {
      expect(c.description).toContain(String(f));
      expect(items[c.id].description).toContain(String(f));
    }
    expect(c.actionCost).toBe('bonus');
    expect(c.description).toContain('Bonus action.');
    expect(items[c.id].description).toContain('Acción adicional.');
  });
});

describe('gear prose', () => {
  const strings = (rows: Rows) => Object.values(rows).flatMap((r) => Object.values(r));
  const all = [
    ...lines.flatMap(([, , en]) => en),
    ...listItems().flatMap((i) => [i.name, i.description ?? '']),
    ...GEAR_SETS.flatMap((s) => [s.name, s.flavor]),
    ...LEGENDARIES.flatMap((l) => [l.name, l.flavor]),
    ...RELIC_SLOTS.flatMap((s) => [RELIC_SLOT_META[s].name, RELIC_SLOT_META[s].blurb]),
    ...strings(items),
    ...strings(setGear),
    ...strings(legendaries),
    ...strings(esRelicSlots as Rows),
    ...Object.values(enEquip),
    ...Object.values(esEquip),
  ];

  it('has no long dashes', () => {
    expect(all.filter((s) => /[\u2013\u2014]/.test(s))).toEqual([]);
  });

  it('gives flavor one short sentence', () => {
    const flavors = [
      ...GEAR_SETS.flatMap((s) => [s.flavor, setGear[s.id].flavor]),
      ...LEGENDARIES.flatMap((l) => [l.flavor, legendaries[l.id].flavor]),
    ];
    expect(flavors.filter((f) => f.length > 90 || f.split('.').length > 2)).toEqual([]);
  });
});
