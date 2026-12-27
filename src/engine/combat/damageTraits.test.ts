import { afterEach, describe, expect, it } from 'vitest';
import { getMonster, listMonsters, _setTestMonster } from '../../content/monsters';
import { getSpell } from '../../content/spells';
import { foes, makeHero, openFight, patchFoe } from '../../test/fight';
import { useSettingsStore } from '../../stores/settingsStore';
import { createDiceRoller } from '../dice';
import type { Monster } from '../../schemas/monster';
import type { CombatState } from '../../types/combat';
import { applyDamage, wardLabel } from './attack/damage';
import { playerAttack } from './attack/playerAttack';
import { endTurn } from './turn';
import { castSpell } from './spells/dispatch';

function dummy(id: string, patch: Partial<Monster>): string {
  _setTestMonster({
    ...getMonster('fire-giant'),
    id,
    name: id,
    ac: 1,
    maxHp: 900,
    resistances: undefined,
    immunities: undefined,
    vulnerabilities: undefined,
    phases: undefined,
    gate: undefined,
    ...patch,
  });
  return id;
}

const lost = (state: CombatState, index = 0) => {
  const hp = foes(state)[index].instance.hp;
  return hp.max - hp.current;
};
const lastLines = (state: CombatState) => state.log.slice(-3).map((l) => l.text).join('\n');

describe('damage traits', () => {
  afterEach(() => useSettingsStore.setState({ locale: 'en' }));

  const hit = (id: string, amount: number, type: 'fire' | 'cold' = 'fire') => {
    const { state, character } = openFight(makeHero('fighter'), [id]);
    return applyDamage(state, foes(state)[0].id, [{ amount, type }], character);
  };

  it('weak takes half again, resisted takes half, immune takes nothing', () => {
    expect(hit(dummy('weakling', { vulnerabilities: ['fire'] }), 11).landed).toBe(16);
    expect(hit(dummy('tough', { resistances: ['fire'] }), 11).landed).toBe(5);
    expect(hit(dummy('proof', { immunities: ['fire'] }), 11).landed).toBe(0);
    expect(hit('proof', 11, 'cold').landed).toBe(11);
  });

  it('a blow of 1 still draws blood unless the creature is immune', () => {
    expect(hit('tough', 1).landed).toBe(1);
    expect(hit('weakling', 1).landed).toBe(1);
    expect(hit('proof', 1).landed).toBe(0);
  });

  it('tells the screen what happened, foe by foe', () => {
    const { state, character } = openFight(makeHero('fighter'), ['weakling', 'proof']);
    const [first, second] = foes(state);
    const one = applyDamage(state, first.id, [{ amount: 10, type: 'fire' }], character);
    const two = applyDamage(one.state, second.id, [{ amount: 10, type: 'fire' }], character);
    expect(two.state.damageTraitEvents).toEqual([
      { id: 1, targetId: first.id, trait: 'weak', damageType: 'fire', from: 10, to: 15 },
      { id: 2, targetId: second.id, trait: 'immune', damageType: 'fire', from: 10, to: 0 },
    ]);
    expect(two.note).toBe(' Immune to fire: 10 becomes 0.');
  });

  it('reads each part of a weapon blow by its own type', () => {
    dummy('steelproof', { immunities: ['slashing'] });
    const fight = openFight(makeHero('paladin', 6), ['steelproof'], { seed: 3 });
    const armed = { ...fight.character, smiteArmed: true };
    let landed = 0;
    let text = '';
    for (let seed = 1; seed < 20 && landed === 0; seed++) {
      const swung = playerAttack(
        { character: armed, state: fight.state, roller: createDiceRoller(seed) },
        foes(fight.state)[0].id,
        'longsword',
      );
      landed = lost(swung.state);
      text = lastLines(swung.state);
    }
    expect(landed).toBeGreaterThan(0);
    expect(text).toMatch(/Immune to slashing: \d+ becomes 0\./);
  });

  it('counts for spells, and the log and the float give the real number', () => {
    dummy('tough', { resistances: ['fire'] });
    const open = (id: string) => openFight(makeHero('wizard', 5), [id], { seed: 5 });
    const cast = (id: string, spellId: string) => {
      const { state, character } = open(id);
      return castSpell({
        character,
        state,
        roller: createDiceRoller(9),
        spellId,
        targetId: foes(state)[0].id,
      }).state;
    };
    dummy('plain', {});
    const plain = lost(cast('plain', 'fire-bolt'));
    const resisted = cast('tough', 'fire-bolt');
    expect(lost(resisted)).toBe(Math.max(1, Math.floor(plain / 2)));
    expect(resisted.spellEffectEvent?.damage).toBe(lost(resisted));
    expect(lastLines(resisted)).toContain(`Resists fire: ${plain} becomes ${lost(resisted)}.`);
    dummy('forceproof', { immunities: ['force'] });
    const missile = cast('forceproof', 'magic-missile');
    expect(lost(missile)).toBe(0);
    expect(lastLines(missile)).toMatch(/takes 0 force\. Immune to force: \d+ becomes 0\./);
  });

  it('says in Spanish what holds a ward up', () => {
    useSettingsStore.setState({ locale: 'es' });
    const { state, character } = openFight(makeHero('fighter', 20), ['yaga-shura', 'heart-ember']);
    const id = foes(state)[0].id;
    expect(wardLabel(state, foes(state)[0].instance)).toBe('Destruye primero la brasa del corazón');
    expect(lastLines(applyDamage(state, id, 50, character).state)).toContain('Destruye primero la brasa del corazón');
    expect(lastLines(applyDamage(state, id, 1, character).state)).toContain('Destruye primero la brasa del corazón');
    const heartless = applyDamage(state, foes(state)[1].id, 9999, character).state;
    expect(wardLabel(heartless, foes(heartless)[0].instance)).toBeUndefined();
  });

  it('counts for fire that keeps burning', () => {
    const fight = openFight(makeHero('fighter'), [dummy('weakling', { vulnerabilities: ['fire'] })]);
    let state = patchFoe(fight.state, 0, { burnDamagePerTurn: 4, burnTurnsRemaining: 1 });
    const theirs = endTurn(state, fight.character);
    state = endTurn(theirs.state, theirs.character).state;
    expect(lost(state)).toBe(6);
  });

  // A wizard's dagger and a druid's sickle do under a quarter of their flame's
  // damage. The bard's lute does about half of its mockery's, so psychic may stay.
  it.each(['wizard', 'druid'] as const)('no creature shuts out the cantrip of the %s', (classId) => {
    for (const level of [1, 5, 10, 20]) {
      const cantrips = (makeHero(classId, level).resources.knownSpells ?? [])
        .map(getSpell)
        .filter((s) => s.level === 0 && s.damageType);
      expect(cantrips.length).toBeGreaterThan(0);
      const shutOut = listMonsters().filter((m) =>
        cantrips.every((s) => m.immunities?.includes(s.damageType!)),
      );
      expect(shutOut.map((m) => m.id)).toEqual([]);
    }
  });
});
