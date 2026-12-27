import { describe, expect, it } from 'vitest';
import { foes, makeHero, openFight, patchFoe } from '../../test/fight';
import { applyDamage } from './attack/damage';
import { monsterAttack } from './attack/monsterAttack';
import { useActionSurge } from './actionSurge';
import { canGuard, guard } from './guard';
import { endTurn, hasRemainingTurnPlay } from './turn';

/** A headsman, bloodied and with his axe up, facing a hero who may guard. */
function chop(seed: number, guarded: boolean) {
  const opened = openFight(makeHero('fighter', 6), ['bugbear-headsman'], { seed });
  const id = foes(opened.state)[0].id;
  const start = {
    state: patchFoe(opened.state, 0, {
      hp: { max: 44, current: 20, temp: 0 },
      phasesEntered: [0],
      pendingTelegraph: { actionKind: 'attack', actionName: 'Overhead Chop', resolveOnRound: 1 },
    }),
    character: opened.character,
  };
  const ready = guarded ? guard(start) : start;
  const waiting = endTurn(ready.state, ready.character);
  const landed = monsterAttack({ roller: opened.roller, ...waiting }, id);
  return { id, roller: opened.roller, before: waiting.character.hp.current, ...landed };
}

describe('Guard', () => {
  it('spends the action, once, and never in the middle of an attack', () => {
    const { state, character } = openFight(makeHero('fighter', 5), ['goblin']);
    const up = guard({ state, character });
    expect(up.character.guarding).toBe(true);
    expect(up.character.actionEconomy.actionUsed).toBe(true);
    expect(canGuard(up.state, up.character)).toBe(false);
    expect(canGuard({ ...state, playerAttacksThisTurn: 1 }, character)).toBe(false);
    const surged = useActionSurge(up);
    expect(surged.character.actionEconomy.actionUsed).toBe(false);
    expect(canGuard(surged.state, surged.character)).toBe(false);
  });

  it('leaves a wizard with nothing else to do, so the turn can end by itself', () => {
    const { state, character } = openFight(makeHero('wizard'), ['goblin']);
    const up = guard({ state, character });
    expect(hasRemainingTurnPlay(up.character, up.state)).toBe(false);
  });

  it('halves every blow until the next turn, on its own log line', () => {
    const { state, character } = openFight(makeHero('fighter', 6), ['goblin']);
    const up = guard({ state, character });
    const first = applyDamage(up.state, 'player', 11, up.character);
    const second = applyDamage(first.state, 'player', 9, first.character);
    expect([first.landed, second.landed]).toEqual([5, 4]);
    expect(second.state.log.filter((l) => /guard holds: half damage/.test(l.text))).toHaveLength(2);

    const afterGoblin = endTurn(endTurn(up.state, up.character).state, up.character);
    expect(afterGoblin.character.guarding).toBe(false);
    expect(applyDamage(afterGoblin.state, 'player', 11, afterGoblin.character).landed).toBe(11);
  });

  it('halves first, so Brace keeps its full bite', () => {
    const { state, character } = openFight(makeHero('fighter', 6), ['goblin']);
    const up = guard({ state, character: { ...character, incomingDamageReduction: 6 } });
    expect(applyDamage(up.state, 'player', 20, up.character).landed).toBe(4);
  });

  it('a charged blow on the guard does half and leaves the foe off balance, even when it misses', () => {
    let hits = 0;
    let misses = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const open = chop(seed, false);
      const covered = chop(seed, true);
      const taken = open.before - open.character.hp.current;
      expect(covered.before - covered.character.hp.current).toBe(Math.floor(taken / 2));
      expect(foes(open.state)[0].instance.offBalance).toBeUndefined();
      expect(foes(covered.state)[0].instance.offBalance).toBe(true);
      if (taken > 0) hits++;
      else misses++;
    }
    expect(hits).toBeGreaterThan(0);
    expect(misses).toBeGreaterThan(0);
  });

  it('an ordinary blow on the guard opens nothing', () => {
    const { roller, state, character } = openFight(makeHero('fighter', 6), ['bugbear-headsman']);
    const up = guard({ state, character });
    const waiting = endTurn(up.state, up.character);
    const after = monsterAttack({ roller, ...waiting }, foes(state)[0].id);
    expect(foes(after.state)[0].instance.offBalance).toBeUndefined();
  });

  it('a foe off balance takes half again as much for one hero turn', () => {
    const { id, state, character } = chop(1, true);
    const mine = endTurn(state, character);
    const hit = applyDamage(mine.state, id, [{ amount: 9, type: 'slashing' }], mine.character);
    expect(hit.landed).toBe(13);
    expect(hit.note).toContain('9 becomes 13');
    expect(hit.state.damageTraitEvents?.at(-1)).toMatchObject({ trait: 'offBalance', from: 9, to: 13 });

    const later = endTurn(mine.state, mine.character);
    expect(foes(later.state)[0].instance.offBalance).toBeUndefined();
    expect(applyDamage(later.state, id, [{ amount: 9, type: 'slashing' }], mine.character).landed).toBe(9);
  });

  it('plays out the same after a save and a reload', () => {
    const live = chop(3, true);
    const saved = JSON.parse(JSON.stringify({ state: live.state, character: live.character }));
    const a = endTurn(live.state, live.character);
    const b = endTurn(saved.state, saved.character);
    const hit = (m: typeof a) => applyDamage(m.state, live.id, [{ amount: 20, type: 'slashing' }], m.character).landed;
    expect(hit(b)).toBe(hit(a));
    expect(hit(a)).toBe(30);
    expect(b.character.guarding).toBe(false);
  });
});
