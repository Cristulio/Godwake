import { describe, it, expect } from 'vitest';
import { listSpells } from '../../../content/spells';
import { listClasses } from '../../../content/classes';
import { listItems, listAffixes } from '../../../content/items';
import { NAMED_GEAR } from '../../../content/items/named';
import { listRaces } from '../../../content/races';
import { listAchievements } from '../../../content/achievements';

import { listBlessings } from '../../../content/blessings';
import { GIFTS } from '../../../content/gifts';
import blessingsEn from '../en/blessings.json';
import giftsEn from '../en/gifts.json';
import blessingsEs from './blessings.json';
import giftsEs from './gifts.json';
import racesEs from './races.json';
import spellsEs from './spells.json';
import classesEs from './classes.json';
import itemsEs from './items.json';
import achievementsEs from './achievements.json';

/** key -> the string fields the es overlay row must carry. */
type Expected = Record<string, string[]>;
type Overlay = Record<string, Record<string, unknown>>;

/**
 * The completeness gate: every id the EN content source exposes must have an es
 * overlay row carrying the required fields, and the overlay must hold no rows
 * that don't map back to an EN id (no orphans). This is what proves the data
 * lane translated everything and nothing stale lingers.
 */
function audit(es: Overlay, expected: Expected) {
  const missing: string[] = [];
  for (const [key, fields] of Object.entries(expected)) {
    const row = es[key];
    if (!row || typeof row !== 'object') {
      missing.push(`missing row: ${key}`);
      continue;
    }
    for (const f of fields) {
      const v = row[f];
      if (typeof v !== 'string' || v.length === 0) missing.push(`missing field: ${key}.${f}`);
    }
  }
  const orphans = Object.keys(es).filter((k) => !(k in expected));
  return { missing, orphans };
}

describe('es/spells.json completeness', () => {
  const expected: Expected = {};
  for (const s of listSpells()) expected[s.id] = ['name', 'description'];

  it('covers every spell id with name + description and no orphans', () => {
    const { missing, orphans } = audit(spellsEs as Overlay, expected);
    expect(missing).toEqual([]);
    expect(orphans).toEqual([]);
  });
});

describe('es/classes.json completeness', () => {
  // Key scheme (collision-free across class / base feature / subclass / subclass
  // feature, since a subclass and its like-named inner feature would otherwise
  // share an id):
  //   class            -> `${classId}`
  //   base feature     -> `${classId}.${featureId}`
  //   subclass         -> `${classId}.${subclassId}`
  //   subclass feature -> `${classId}.${subclassId}.${featureId}`
  const expected: Expected = {};
  for (const c of listClasses()) {
    expected[c.id] = ['name'];
    for (const feats of Object.values(c.featuresByLevel)) {
      for (const f of feats) expected[`${c.id}.${f.id}`] = ['name', 'description'];
    }
    for (const sub of c.subclasses) {
      expected[`${c.id}.${sub.id}`] = [
        'name',
        'description',
        'archetype',
        ...sub.bottomLine.levers.map((_, i) => `lever${i}`),
      ];
      for (const feats of Object.values(sub.featuresByLevel)) {
        for (const f of feats) expected[`${c.id}.${sub.id}.${f.id}`] = ['name', 'description'];
      }
    }
  }

  it('covers every class, feature, subclass and subclass-feature with no orphans', () => {
    const { missing, orphans } = audit(classesEs as Overlay, expected);
    expect(missing).toEqual([]);
    expect(orphans).toEqual([]);
  });
});

describe('es/items.json completeness', () => {
  const expected: Expected = {};
  for (const it of [...listItems(), ...NAMED_GEAR]) {
    const fields = ['name'];
    if (typeof (it as { description?: unknown }).description === 'string') fields.push('description');
    expected[it.id] = fields;
  }
  for (const a of listAffixes()) expected[a.id] = ['word', 'effect'];

  it('covers every item (+ description where the source has one) and affix with no orphans', () => {
    const { missing, orphans } = audit(itemsEs as Overlay, expected);
    expect(missing).toEqual([]);
    expect(orphans).toEqual([]);
  });
});

/** These have their words in a file for each language, so both must say the same things. */
describe('blessings and gifts', () => {
  const keys = (value: unknown, path = ''): string[] =>
    value && typeof value === 'object' ? Object.entries(value).flatMap(([key, inner]) => keys(inner, `${path}.${key}`)) : [path];

  it('say the same things in both languages, and every one of them is there', () => {
    expect(keys(blessingsEs)).toEqual(keys(blessingsEn));
    expect(keys(giftsEs)).toEqual(keys(giftsEn));
    for (const { id } of listBlessings()) expect(blessingsEn[id]).toMatchObject({ name: expect.any(String), effect: expect.any(String), flavor: expect.any(String) });
    for (const id of GIFTS) expect(giftsEn[id]).toMatchObject({ name: expect.any(String), get: expect.any(String), pay: expect.any(String) });
  });
});

describe('es/achievements.json completeness', () => {
  // Every achievement id (hidden ones too — their revealed text still needs es)
  // must carry a name + description, and the overlay holds no orphan rows.
  const expected: Expected = {};
  for (const a of listAchievements()) expected[a.id] = ['name', 'description'];

  it('covers every achievement with name + description and no orphans', () => {
    const { missing, orphans } = audit(achievementsEs as Overlay, expected);
    expect(missing).toEqual([]);
    expect(orphans).toEqual([]);
  });
});

describe('es/races.json completeness', () => {
  // race -> the name plus every feature's name + description, keyed flat within
  // the race row as `${featureId}.name` / `${featureId}.description` (the tc
  // seam looks up es[raceId][field], so the feature key is just a field string).
  const expected: Expected = {};
  for (const r of listRaces()) {
    const fields = ['name'];
    for (const f of r.features) {
      fields.push(`${f.id}.name`, `${f.id}.description`);
    }
    expected[r.id] = fields;
  }

  it('covers every race name + feature name/description with no orphans', () => {
    const { missing, orphans } = audit(racesEs as Overlay, expected);
    expect(missing).toEqual([]);
    expect(orphans).toEqual([]);
  });
});
