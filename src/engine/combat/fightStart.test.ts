import { describe, expect, it } from 'vitest';
import { makeHero, openFight } from '../../test/fight';

describe('a new fight starts clean', () => {
  it('drops the ascendant form left over from the last fight', () => {
    for (const classId of ['wizard', 'bard'] as const) {
      const hero = makeHero(classId, 17, { resources: { ascendantRoundsRemaining: 3 } });
      const { character } = openFight(hero, ['fire-giant']);
      expect(character.resources.ascendantRoundsRemaining).toBe(0);
    }
  });

  it('drops a half-spent heal over time for every class that casts one', () => {
    for (const classId of ['druid', 'bard', 'paladin'] as const) {
      const hero = makeHero(classId, 5, { resources: { regrowthTurnsRemaining: 2, regrowthHealPerTurn: 6 } });
      const { character } = openFight(hero, ['fire-giant']);
      expect(character.resources.regrowthTurnsRemaining).toBe(0);
    }
  });

  it('drops advantage and a braced guard nobody spent', () => {
    for (const classId of ['fighter', 'barbarian', 'paladin', 'rogue'] as const) {
      const hero = makeHero(classId, 3, { nextAttackAdvantage: true, incomingDamageReduction: 9 });
      const { character } = openFight(hero, ['fire-giant']);
      expect(character.nextAttackAdvantage).toBe(false);
      expect(character.incomingDamageReduction).toBe(0);
    }
  });

  it('keeps the advantage that boss knowledge gives for this very fight', () => {
    const hero = makeHero('fighter', 5, { bossIntel: { 'athkatla-magistrate': 'battle-plan' } });
    const { character } = openFight(hero, ['athkatla-magistrate'], { isBoss: true });
    expect(character.nextAttackAdvantage).toBe(true);
    expect(character.nextSaveAdvantage).toBe(true);
  });

  it('gives every log line its own id when the bow fires before the first turn', () => {
    const { state } = openFight(makeHero('ranger', 3), ['fire-giant'], { twistId: 'cursed-ground' });
    const ids = state.log.map((e) => e.id);
    expect(ids.length).toBeGreaterThan(2);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
