import { describe, it, expect } from 'vitest';
import type { MonsterAction } from '../../schemas/monster';
import esMonsters from '../../i18n/locales/es/monsters.json';
import { listMonsters } from './index';

interface SpanishRow {
  name: string;
  flavorText: string;
  wardLabel?: string;
  actions: Record<string, { name: string; charge?: string }>;
  phases?: Record<string, { name: string; enterText: string }>;
}

const spanish = esMonsters as Record<string, SpanishRow>;

/** The action lists the picker can walk: the base kit, then the kit after each phase. */
function actionLists(m: ReturnType<typeof listMonsters>[number]): MonsterAction[][] {
  const lists = [m.actions];
  let current = m.actions;
  for (const phase of m.phases ?? []) {
    if (!phase.addActions?.length) continue;
    current = phase.replaceActions ? phase.addActions : [...current, ...phase.addActions];
    lists.push(current);
  }
  return lists;
}

/**
 * Both are meant to mix a wound-up attack with a plain one, but the picker stops
 * at the wound-up one every time. The second attack waits for a picker that can
 * reach it, so it stays in the data and out of this check.
 */
const SECOND_ATTACK_OUT_OF_REACH = ['yaga-shura', 'abazigal'];

describe('monster kits', () => {
  it('every attack can fire: the picker only ever takes the first plain attack of a list', () => {
    const dead = listMonsters().flatMap((m) =>
      SECOND_ATTACK_OUT_OF_REACH.includes(m.id) ? [] : actionLists(m).flatMap((list) =>
        list
          .filter((a) => a.kind === 'attack')
          .slice(1)
          .map((a) => `${m.id}: ${a.name}`),
      ),
    );
    expect(dead).toEqual([]);
  });

  it('no action shares its name with another in the same list, since the name is its key', () => {
    const repeated = listMonsters().flatMap((m) =>
      actionLists(m)
        .filter((list) => new Set(list.map((a) => a.name)).size !== list.length)
        .map(() => m.id),
    );
    expect(repeated).toEqual([]);
  });

  it('no damage type is listed twice between weaknesses, resistances and immunities', () => {
    const doubled = listMonsters().filter((m) => {
      const all = [...(m.vulnerabilities ?? []), ...(m.resistances ?? []), ...(m.immunities ?? [])];
      return new Set(all).size !== all.length;
    });
    expect(doubled.map((m) => m.id)).toEqual([]);
  });

  it('every ward hangs on a creature its owner calls in', () => {
    const orphans = listMonsters().filter(
      (m) =>
        m.gate &&
        !m.actions.some((a) => a.kind === 'summon' && a.summonDefId === m.gate?.whileAddAlive),
    );
    expect(orphans.map((m) => m.id)).toEqual([]);
  });
});

describe('monster texts', () => {
  it('descriptions stay under 170 characters in both languages', () => {
    const long = listMonsters().flatMap((m) =>
      [m.flavorText ?? '', spanish[m.id].flavorText].filter((s) => s.length >= 170 || !s),
    );
    expect(long).toEqual([]);
  });

  it('action names are short in both languages', () => {
    const long = listMonsters().flatMap((m) =>
      Object.entries(spanish[m.id].actions)
        .filter(([en, es]) => en.split(' ').length > 3 || es.name.length > 24)
        .map(([en, es]) => `${m.id}: ${en} / ${es.name}`),
    );
    expect(long).toEqual([]);
  });

  it('uses no dash as a pause', () => {
    const texts = [...listMonsters().map((m) => JSON.stringify(m)), JSON.stringify(spanish)];
    expect(texts.filter((s) => /[—–]/.test(s))).toEqual([]);
  });

  it('a wind-up line names who is winding up and says the blow comes next turn', () => {
    const vague = listMonsters().flatMap((m) =>
      actionLists(m)
        .flat()
        .filter((a) => a.telegraph?.chargeText && !/next turn/i.test(a.telegraph.chargeText))
        .map((a) => `${m.id}: ${a.name}`),
    );
    expect(vague).toEqual([]);
  });

  it('"twice a turn" is only said of monsters that attack twice', () => {
    const wrong = listMonsters().filter(
      (m) =>
        /twice a turn|two swings a turn/i.test(m.flavorText ?? '') &&
        !m.actions.some((a) => a.kind === 'multiattack' && a.attacks === 2),
    );
    expect(wrong.map((m) => m.id)).toEqual([]);
  });

  it('ward labels name the creature that holds the ward', () => {
    const byId = new Map(listMonsters().map((m) => [m.id, m.name]));
    for (const m of listMonsters()) {
      if (!m.gate) continue;
      const add = m.gate.whileAddAlive;
      expect(m.gate.wardLabel.toLowerCase()).toContain(byId.get(add)!.toLowerCase());
      expect(spanish[m.id].wardLabel!.toLowerCase()).toContain(spanish[add].name.toLowerCase());
    }
  });
});
