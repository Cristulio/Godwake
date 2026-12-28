import { describe, expect, it } from 'vitest';
import { getItem, listItems } from '../../content/items';
import { NAMED_GEAR } from '../../content/items/named';
import { computeAC } from '../character/derived';
import { foes, makeHero, openFight, patchFoe } from '../../test/fight';
import { logLine } from '../../test/logLine';
import { playerAttack } from './attack/playerAttack';
import { monsterAttack } from './attack/monsterAttack';
import { guard } from './guard';
import { endTurn } from './turn';
import { t } from '../../i18n';

const wearing = (gear: Partial<Record<'mainHand' | 'offHand' | 'armor', string>>, level = 3) => {
  const hero = makeHero('fighter', level);
  const worn = Object.fromEntries(Object.entries(gear).map(([slot, itemId]) => [slot, itemId ? { itemId, quantity: 1 } : null]));
  return { ...hero, equipped: { ...hero.equipped, ...worn } };
};
const sure = { rerollMissesEncounterRemaining: 0 };
const health = (s: Parameters<typeof foes>[0]) => foes(s).map((f) => f.instance.hp.current);

/** Swings until it hits: what matters here is what a hit does. */
function hit(hero: ReturnType<typeof makeHero>, monsters: string[], left: number[], weapon: string) {
  for (let seed = 1; seed < 60; seed++) {
    const opened = openFight(hero, monsters, { seed });
    let state = { ...opened.state, ...sure };
    left.forEach((n, i) => { state = patchFoe(state, i, { hp: { max: 30, current: n, temp: 0 } }); });
    const after = playerAttack({ roller: opened.roller, character: opened.character, state }, foes(state)[0].id, weapon);
    if (after.state.lastAttack?.hit) return after;
  }
  throw new Error('never hit');
}

describe('gear with a name of its own', () => {
  it('stays out of shops and spoils', () => {
    for (const item of NAMED_GEAR) {
      expect(getItem(item.id)).toBe(item);
      expect(listItems()).not.toContain(item);
    }
  });

  it('Headsman: damage left over from a kill goes on to the next enemy, and the next', () => {
    const { state } = hit(wearing({ mainHand: 'headsman', offHand: '' }), ['goblin', 'goblin', 'goblin'], [1, 2, 30], 'headsman');
    const dealt = state.lastAttack!.damageDealt!;
    expect(dealt).toBeGreaterThan(3);
    expect(health(state)).toEqual([0, 0, 30 - (dealt - 3)]);
    expect(state.log.filter((l) => logLine('carriesOn').test(l.text))).toHaveLength(2);
  });

  it('Headsman: nothing is left over when the enemy lives, and other weapons waste it', () => {
    expect(health(hit(wearing({ mainHand: 'headsman', offHand: '' }), ['goblin', 'goblin'], [30, 30], 'headsman').state)[1]).toBe(30);
    expect(health(hit(wearing({ mainHand: 'longsword' }), ['goblin', 'goblin'], [1, 30], 'longsword').state)[1]).toBe(30);
  });

  it('Headsman: the fight ends when what is left over kills the last one', () => {
    expect(hit(wearing({ mainHand: 'headsman', offHand: '' }), ['goblin', 'goblin'], [1, 1], 'headsman').state.status).toBe('player-victory');
  });

  const chop = (offHand: string, guarded: boolean) => {
    const opened = openFight(wearing({ offHand }, 6), ['bugbear-headsman'], { seed: 3 });
    const id = foes(opened.state)[0].id;
    const start = { state: patchFoe(opened.state, 0, { hp: { max: 60, current: 28, temp: 0 }, phasesEntered: [0], pendingTelegraph: { actionKind: 'attack', actionName: 'Overhead Chop', resolveOnRound: 1 } }), character: opened.character };
    const ready = guarded ? guard(start) : start;
    const waiting = endTurn(ready.state, ready.character);
    return monsterAttack({ roller: opened.roller, ...waiting }, id);
  };

  it('Tollgate: a charged blow on the guard is answered at once with the most the weapon can do', () => {
    const { state, character } = chop('tollgate', true);
    const dealt = 28 - health(state)[0];
    expect(dealt).toBeGreaterThanOrEqual(8 + 3);
    expect(state.log.some((l) => logLine('strikesBack').test(l.text))).toBe(true);
    expect(foes(state)[0].instance.offBalance).toBe(true);
    expect(character.actionEconomy).toEqual(chop('shield', true).character.actionEconomy);
  });

  it('Tollgate: does nothing without Guard, and a plain shield never answers', () => {
    expect(health(chop('tollgate', false).state)).toEqual([28]);
    expect(health(chop('shield', true).state)).toEqual([28]);
  });

  const bitten = (armor: string, from: number, spent = false) => {
    for (let seed = 1; seed < 80; seed++) {
      const hero = wearing({ armor });
      const opened = openFight({ ...hero, hp: { max: 40, current: from, temp: 0 } }, ['skeleton'], { seed });
      const waiting = endTurn({ ...opened.state, secondBreathSpent: spent }, opened.character);
      const after = monsterAttack({ roller: opened.roller, ...waiting }, foes(waiting.state)[0].id);
      if (after.character.hp.current < 20 && after.character.hp.current > 0 && after.character.hp.current < from) return after;
    }
    throw new Error('never hurt enough');
  };

  it("Widow's Plate: the first fall below half health gives another turn, once a fight", () => {
    const { state, character } = bitten('widows-plate', 21);
    expect(character.resources.extraTurnsRemaining).toBe(1);
    expect(state.secondBreathSpent).toBe(true);
    expect(state.log.some((l) => logLine('secondBreath').test(l.text))).toBe(true);
    expect(bitten('widows-plate', 21, true).character.resources.extraTurnsRemaining ?? 0).toBe(0);
    expect(bitten('widows-plate', 18).character.resources.extraTurnsRemaining ?? 0).toBe(0);
    expect(bitten('chain-mail', 21).character.resources.extraTurnsRemaining ?? 0).toBe(0);
  });

  it('protects as much as its card says', () => {
    const ac = (gear: Parameters<typeof wearing>[0]) => computeAC(wearing(gear));
    expect(ac({ offHand: 'tollgate' }) - ac({ offHand: 'shield' })).toBe(1);
    expect(ac({ armor: 'widows-plate' })).toBeGreaterThan(ac({ armor: 'chain-mail' }) - 1);
    for (const { id } of NAMED_GEAR) for (const key of ['name', 'power']) expect(t(`fight.gear.${id}.${key}`)).not.toContain('fight.gear');
  });
});
