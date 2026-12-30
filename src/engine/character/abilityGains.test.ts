import { describe, expect, it } from 'vitest';
import { listClasses } from '../../content/classes';
import { foes, openFight } from '../../test/fight';
import type { Character } from '../../types/character';
import { ABILITY_NAMES } from '../../types/abilities';
import { forecastAttack } from '../combat/forecast';
import { abilityOffers, sparringPartner } from './abilityGains';
import { buildPlayerCharacter, presetCreationInput } from './defaultCharacter';
import { computeAC, effectiveAbilityScores } from './derived';
import { applyLevelUp } from './leveling';

function heroAt(classId: (typeof CLASSES)[number], level: number): Character {
  let hero = buildPlayerCharacter(presetCreationInput(classId));
  while (hero.level < level) hero = applyLevelUp(hero);
  return hero;
}
const CLASSES = listClasses().map((c) => c.id);
const offersFor = (hero: Character, chapter = 2) => abilityOffers(hero, effectiveAbilityScores(hero), sparringPartner(chapter), chapter);

describe('what each ability point changes', () => {
  it('every ability below 20 says something, with a number, for every class', () => {
    for (const id of CLASSES) {
      for (const level of [3, 11]) {
        for (const { ability, points, gains } of offersFor(heroAt(id, level))) {
          const at = `${id} ${ability} at level ${level}`;
          expect(gains.length, at).toBeGreaterThan(0);
          expect(points, at).toBeGreaterThanOrEqual(1);
          expect(points, at).toBeLessThanOrEqual(2);
          for (const g of gains) expect(g.kind === 'hit' ? g.to - g.from : g.by, `${at}: ${g.kind}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('the first one is what this class fights with', () => {
    const first = Object.fromEntries(CLASSES.map((id) => [id, offersFor(heroAt(id, 3))[0].ability]));
    expect(first).toEqual({ fighter: 'str', rogue: 'dex', wizard: 'int', barbarian: 'str', ranger: 'dex', druid: 'wis', monk: 'dex', bard: 'cha', paladin: 'str' });
  });

  it('is what the fight does once the points are spent', () => {
    const hero = heroAt('fighter', 3);
    const foe = sparringPartner(2);
    const spent = (points: number) => applyLevelUp({ ...hero, runAsiGains: { str: points } });
    const blow = (c: Character) => {
      const { character, state } = openFight(c, [foe.id], { chapter: 2 });
      return forecastAttack(character, state, foes(state)[0].id)!;
    };
    const { points, gains } = offersFor(hero)[0];
    const [was, now] = [blow(spent(0)), blow(spent(points))];
    expect(gains).toContainEqual({ kind: 'hit', from: Math.round(was.chance * 100), to: Math.round(now.chance * 100), spell: undefined });
    expect(gains).toContainEqual({ kind: 'damage', by: now.damage[0] - was.damage[0], spell: undefined });
  });

  it('counts armor and HP on the level that is coming', () => {
    for (const id of CLASSES) {
      const hero = heroAt(id, 3);
      const offers = offersFor(hero);
      for (const ability of ABILITY_NAMES) {
        const { points, gains } = offers.find((o) => o.ability === ability)!;
        const after = applyLevelUp({ ...hero, runAsiGains: { [ability]: points } }), before = applyLevelUp(hero);
        const by = (kind: 'armor' | 'hp') => gains.find((g) => g.kind === kind) ?? { by: 0 };
        expect(by('armor'), `${id} ${ability}`).toMatchObject({ by: computeAC(after) - computeAC(before) });
        expect(by('hp'), `${id} ${ability}`).toMatchObject({ by: after.hp.max - before.hp.max });
      }
    }
  });
});
