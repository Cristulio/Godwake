import { afterEach, describe, expect, it } from 'vitest';
import { getMonster, listMonsters, _clearTestMonsters, _setTestMonster } from '../../content/monsters';
import type { MonsterAction } from '../../schemas/monster';
import type { CombatState } from '../../types/combat';
import { foes, makeHero, openFight, patchFoe } from '../../test/fight';
import { monsterAttack } from './attack';
import { applyDamage } from './attack/damage';
import { endTurn } from './turn';

/** Every round, what the first foe did: its swings by name, 'charge' for a wind-up, 'heal' for healing. */
function watch(monsterIds: string[], rounds: number, patch: (s: CombatState) => CombatState = (s) => s): string[][] {
  const hero = makeHero('fighter', 20);
  const fight = openFight({ ...hero, hp: { current: 9000, max: 9000, temp: 0 } }, monsterIds);
  let state = patch(fight.state);
  let character = fight.character;
  const seen: string[][] = [];
  while (seen.length < rounds) {
    const turn = endTurn(state, character);
    ({ state, character } = turn);
    const actor = state.combatants.find((c) => c.id === state.turnOrder[state.currentTurnIndex]);
    if (actor?.kind !== 'monster') continue;
    const before = foes(state)[0].instance;
    ({ state, character } = monsterAttack({ roller: fight.roller, state, character }, actor.id));
    if (actor.id !== foes(state)[0].id) continue;
    const after = foes(state)[0].instance;
    seen.push([
      ...(state.attackEvents ?? []).map((e) => e.actionName ?? '?'),
      ...(after.pendingTelegraph && after.pendingTelegraph !== before.pendingTelegraph ? ['charge'] : []),
      ...(after.hp.current > before.hp.current ? ['heal'] : []),
    ]);
  }
  return seen;
}

describe('what a creature does with its turn', () => {
  afterEach(() => _clearTestMonsters());

  it.each([
    ['yaga-shura', 'Burning Boulder', 'Burning Hammer'],
    ['abazigal', 'Lightning Breath', 'Bite and Claws'],
  ])('%s throws a normal blow with its second action', (id, big, small) => {
    const turns = watch([id], 8);
    const steady = turns.slice(3);
    expect(steady.filter((t) => t.includes('charge')).every((t) => t.includes(small))).toBe(true);
    expect(steady.filter((t) => t.includes(big)).every((t) => t.includes(small) && !t.includes('charge'))).toBe(true);
    expect(steady.some((t) => t.includes(big))).toBe(true);
  });

  it.each([
    ['sphere-aberration', ['heal', 'swing', 'heal', 'swing', 'heal', 'swing']],
    ['deathless-penitent', ['swing', 'heal', 'charge', 'swing', 'heal', 'charge']],
  ])('%s never heals twice without attacking in between', (id, expected) => {
    const swing = getMonster(id).actions.find((a) => a.kind === 'attack')!.name;
    // Its first intent dates from before the wounds.
    const [, ...turns] = watch([id], 7, (s) => patchFoe(s, 0, { hp: { current: 5, max: 900, temp: 0 } }));
    expect(turns).toEqual(expected.map((what) => [what === 'swing' ? swing : what]));
  });

  it('no creature may heal or ward two turns in a row', () => {
    for (const m of listMonsters()) {
      const all = [...m.actions, ...(m.phases ?? []).flatMap((p) => p.addActions ?? [])];
      for (const a of all) {
        if (a.kind === 'sustain') expect(a.cooldownRounds ?? 2, `${m.id} ${a.name}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it.each(['heals', 'wards'])('a creature that only %s its allies attacks once they are gone', (how) => {
    const swing: MonsterAction = { kind: 'attack', name: 'Mace', attackBonus: 9, damage: '1d6+3', damageType: 'bludgeoning' };
    const help: MonsterAction =
      how === 'heals'
        ? { kind: 'sustain', name: 'Mend', target: 'ally', heal: '2d6' }
        : { kind: 'sustain', name: 'Shield', target: 'ally', wardTempHp: 10 };
    _setTestMonster({ ...getMonster('fire-giant'), id: 'helper', bossMechanic: undefined, actions: [help, swing] });
    const fight = openFight(makeHero('fighter', 10), ['helper', 'goblin']);
    // The helper has already announced its help when the hero fells the goblin.
    const hurt = patchFoe(fight.state, 1, { hp: { current: 1, max: 7, temp: 0 } });
    const announced = patchFoe(hurt, 0, {
      intent: { kind: 'ward', actionKind: 'sustain', actionName: help.name },
    });
    const alone = applyDamage(announced, foes(announced)[1].id, 50, fight.character).state;
    const after = monsterAttack({ roller: fight.roller, state: alone, character: fight.character }, foes(alone)[0].id);
    expect(after.state.attackEvents?.map((e) => e.actionName)).toEqual(['Mace']);
  });
});
