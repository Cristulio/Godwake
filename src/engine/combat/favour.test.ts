import { describe, expect, it } from 'vitest';
import { getMonster } from '../../content/monsters';
import type { CombatState, MonsterCombatant } from '../../types/combat';
import { createDiceRoller } from '../dice';
import { buildPlayerCharacter, presetCreationInput } from '../character/defaultCharacter';
import { createCombat } from './createCombat';
import { callFavour, canCallFavour, favourWorthCalling } from './favour';
import { endTurn, isPlayerTurn } from './turn';
import { monsterAttack } from './attack';

function fight(favours: string[], defs = ['kobold', 'kobold'], isBoss = false) {
  const character = buildPlayerCharacter(presetCreationInput('fighter'));
  return createCombat({ roller: createDiceRoller('favour'), character, monsters: defs.map((id) => ({ def: getMonster(id) })), isBoss, favours });
}
const foes = (s: CombatState) => s.combatants.filter((c): c is MonsterCombatant => c.kind === 'monster');

describe('calling in a favour', () => {
  it('costs no action, works once and only once a turn', () => {
    const f = fight(['captain', 'captain']);
    const r = callFavour(f, 'captain');
    expect(r.character.actionEconomy.actionUsed).toBe(false);
    expect(r.state.favours).toEqual(['captain']);
    expect(r.state.favoursCalled).toEqual(['captain']);
    expect(canCallFavour(r.state, r.character)).toBe(false);
    expect(callFavour(r, 'captain').state).toBe(r.state);
  });

  it('nobody comes who owes you nothing', () => {
    const f = fight(['captain']);
    expect(callFavour(f, 'elf').state).toBe(f.state);
  });

  it('a strike takes nearly half of a common enemy, and a sixth of a boss', () => {
    const share = (s: CombatState) => 1 - foes(s)[0].instance.hp.current / foes(s)[0].instance.hp.max;
    expect(share(callFavour(fight(['captain'], ['bugbear']), 'captain').state)).toBeCloseTo(0.45, 1);
    expect(share(callFavour(fight(['captain'], ['bugbear'], true), 'captain').state)).toBeCloseTo(0.15, 1);
  });

  it('a volley reaches everybody, and can win the fight', () => {
    const f = fight(['host']);
    expect(foes(callFavour(f, 'host').state).every((m) => m.instance.hp.current < m.instance.hp.max)).toBe(true);
    const weak: CombatState = { ...f.state, combatants: f.state.combatants.map((c) => (c.kind === 'monster' ? { ...c, instance: { ...c.instance, hp: { ...c.instance.hp, current: 1 } } } : c)) };
    expect(callFavour({ ...f, state: weak }, 'host').state.status).toBe('player-victory');
  });

  it('mends and covers by a share of the health', () => {
    const f = fight(['pilgrim', 'soldier']);
    const hurt = { ...f.character, hp: { ...f.character.hp, current: 1 } };
    expect(callFavour({ character: hurt, state: f.state }, 'pilgrim').character.hp.current).toBe(1 + Math.round(hurt.hp.max * 0.4));
    expect(callFavour({ character: hurt, state: f.state }, 'soldier').character.hp.temp).toBe(Math.round(hurt.hp.max * 0.4));
  });

  it('stops the enemy that is charging, and its blow with it', () => {
    const f = fight(['warden'], ['bugbear', 'kobold']);
    const charging = foes(f.state)[1].id;
    const state: CombatState = {
      ...f.state,
      combatants: f.state.combatants.map((c) =>
        c.kind === 'monster' && c.id === charging ? { ...c, instance: { ...c.instance, pendingTelegraph: { actionKind: 'attack', actionName: 'Dagger', resolveOnRound: 2 } } } : c,
      ),
    };
    expect(favourWorthCalling(state, f.character)).toBe('warden');
    let at = callFavour({ character: f.character, state }, 'warden') as { state: CombatState; character: typeof f.character };
    at = endTurn(at.state, at.character);
    while (!isPlayerTurn(at.state) && at.state.status === 'active') {
      const id = at.state.turnOrder[at.state.currentTurnIndex];
      const swung = monsterAttack({ roller: createDiceRoller('stop'), character: at.character, state: at.state }, id);
      at = endTurn(swung.state, swung.character);
    }
    expect(foes(at.state).find((m) => m.id === charging)!.instance.pendingTelegraph).toBeUndefined();
  });
});
