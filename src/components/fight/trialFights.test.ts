import { describe, expect, it } from 'vitest';
import { endTurn, monsterAttack } from '../../engine/combat';
import { runAutoTurn } from '../../engine/combat/actionPolicy';
import { getActiveRoller } from '../../engine/dice';
import { applyDamage } from '../../engine/combat/attack/damage';
import { refreshMonsterIntents } from '../../engine/combat/attack/monsterIntent';
import { FIGHTS, HEROES, openTrialFight, trialHero, type TrialFight } from './trialFights';

function wins(classId: (typeof HEROES)[number], n: TrialFight, times: number): number {
  let won = 0;
  for (let i = 0; i < times; i++) {
    let { state, character } = openTrialFight(trialHero(classId), n, `odds-${i}`);
    for (let k = 0; k < 400 && state.status === 'active'; k++) {
      const who = state.turnOrder[state.currentTurnIndex], roller = getActiveRoller();
      ({ state, character } = who === 'player' ? runAutoTurn(roller, state, character) : monsterAttack({ roller, state, character }, who));
      if (state.status === 'active') ({ state, character } = endTurn(state, character));
    }
    if (state.status === 'player-victory') won++;
  }
  return won / times;
}

describe('the trial', () => {
  it.each(HEROES)('lets the %s get past the first fight, even on Auto', (id) => {
    expect(wins(id, 0, 120)).toBeGreaterThanOrEqual(0.8);
  });

  it('keeps Karzok dangerous, not hopeless', () => {
    const all = HEROES.map((id) => wins(id, 1, 120));
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0.5);
    expect(all.reduce((a, b) => a + b) / all.length).toBeLessThan(0.9);
  });

  it('kills whoever takes a killing blow', () => {
    const { state, character } = openTrialFight(trialHero('wizard'), 1, 'x');
    expect(applyDamage(state, 'player', [{ amount: 999, type: 'bludgeoning' }], character).character.hp.current).toBe(0);
  });

  it('starts everyone at full health', () => {
    for (const n of [0, 1, 2] as const) for (const q of openTrialFight(trialHero('fighter'), n, 'x').state.combatants) if (q.kind === 'monster') expect(q.instance.hp.current).toBe(q.instance.hp.max);
    expect(FIGHTS).toHaveLength(3);
  });

  it.each([0, 1, 2] as const)('announces from the first turn what fight %s really does', (n) => {
    const { state, character } = openTrialFight(trialHero('fighter'), n, 'x');
    expect(refreshMonsterIntents(state, character)).toBe(state);
  });

  it('puts six in the room from the start when it says six', () => {
    expect(openTrialFight(trialHero('wizard'), 2, 'x').state.combatants.filter((q) => q.kind === 'monster')).toHaveLength(6);
  });

  it('gives every enemy a name of its own, because blows find them by name', () => {
    for (const n of [0, 1, 2] as const) {
      const names = openTrialFight(trialHero('wizard'), n, 'x').state.combatants.flatMap((q) => (q.kind === 'monster' ? [q.instance.displayName] : []));
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it('gives everybody a chance against six', () => {
    const all = HEROES.map((id) => wins(id, 2, 60));
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0.4);
  });
});
