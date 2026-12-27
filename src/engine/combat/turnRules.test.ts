import { afterEach, describe, expect, it } from 'vitest';
import { getMonster, _clearTestMonsters, _setTestMonster } from '../../content/monsters';
import { foes, makeHero, openFight, patchFoe } from '../../test/fight';
import { useMetaStore } from '../../stores/metaStore';
import { withResetActionEconomy } from '../character/actions';
import { useActionSurge } from './actionSurge';
import { applyDamage, evaluateCombatEnd, monsterAttack, playerAttack } from './attack';
import { applyParalyze, lockOutActionEconomy } from './holdPerson';
import { useMartialDefense } from './martialResource';
import { useStunningStrike } from './monk';
import { useDivineSmite } from './paladin';
import { useRage } from './rage';
import { endTurn, hasRemainingTurnPlay } from './turn';

const held = { rounds: 3, saveDC: 99, saveAbility: 'wis' as const };

describe('who may act', () => {
  it('a held fighter cannot surge out of the hold', () => {
    const fight = openFight(makeHero('fighter', 5), ['fire-giant']);
    const character = lockOutActionEconomy(applyParalyze(fight.character, held));
    const after = useActionSurge({ character, state: fight.state });
    expect(after.character).toBe(character);
    expect(hasRemainingTurnPlay(character, fight.state)).toBe(false);
  });

  it('a held hero cannot brace, arm a stunning blow or ready a smite', () => {
    for (const [classId, use] of [
      ['barbarian', useMartialDefense],
      ['ranger', useMartialDefense],
      ['monk', useStunningStrike],
      ['paladin', useDivineSmite],
    ] as const) {
      const fight = openFight(makeHero(classId, 6), ['fire-giant']);
      const free = use({ state: fight.state, character: fight.character });
      expect(free.character, classId).not.toBe(fight.character);
      const character = lockOutActionEconomy(applyParalyze(fight.character, held));
      expect(use({ state: fight.state, character }).character, classId).toBe(character);
    }
  });

  it('a swing needs an action, or a bonus swing already paid for', () => {
    const { roller, state, character } = openFight(makeHero('fighter', 1), ['fire-giant']);
    const target = foes(state)[0].id;
    const first = playerAttack({ roller, state, character }, target, 'longsword');
    expect(first.character.actionEconomy.actionUsed).toBe(true);
    const second = playerAttack({ roller, ...first }, target, 'longsword');
    expect(second.state).toBe(first.state);
    expect(second.character).toBe(first.character);
  });

  it('a swing at a fallen foe costs nothing', () => {
    const { roller, state, character } = openFight(makeHero('fighter', 1), ['fire-giant', 'fire-giant']);
    const fallen = patchFoe(state, 0, { hp: { current: 0, max: 10, temp: 0 } });
    const swing = playerAttack({ roller, state: fallen, character }, foes(fallen)[0].id, 'longsword');
    expect(swing.state).toBe(fallen);
    expect(swing.character).toBe(character);
  });

  it('a fallen foe does not act, and nobody acts once the fight is over', () => {
    const { roller, state, character } = openFight(makeHero('fighter', 1), ['fire-giant', 'fire-giant']);
    const fallen = patchFoe(state, 0, { hp: { current: 0, max: 10, temp: 0 } });
    expect(monsterAttack({ roller, state: fallen, character }, foes(fallen)[0].id).state).toBe(fallen);
    const over = { ...state, status: 'player-victory' as const };
    expect(monsterAttack({ roller, state: over, character }, foes(over)[0].id).state).toBe(over);
  });

  it('announces the end of a fight once', () => {
    const { state, character } = openFight(makeHero('fighter', 1), ['goblin']);
    const won = applyDamage(state, foes(state)[0].id, 999, character);
    const ended = evaluateCombatEnd(won.state, won.character);
    expect(ended.state.status).toBe('player-victory');
    expect(evaluateCombatEnd(ended.state, ended.character).state).toBe(ended.state);
  });
});

describe('when the turn ends by itself', () => {
  const spent = <T extends { actionEconomy: object }>(c: T): T => ({
    ...c,
    actionEconomy: { actionUsed: true, bonusActionUsed: false, reactionUsed: false },
  });

  it('waits for a hurt paladin with mercy left in the well', () => {
    const { state, character } = openFight(makeHero('paladin', 1), ['fire-giant']);
    const hurt = spent({ ...character, hp: { ...character.hp, current: 1 } });
    expect(hasRemainingTurnPlay(hurt, state)).toBe(true);
    expect(hasRemainingTurnPlay(spent(character), state)).toBe(false);
  });

  it('waits for a hurt bard who can still sing a bonus-action heal', () => {
    const hero = makeHero('bard', 3);
    const { state, character } = openFight(
      { ...hero, resources: { ...hero.resources, knownSpells: ['healing-word'], spellSlots: { 2: 1 } } },
      ['fire-giant'],
    );
    const hurt = spent({ ...character, hp: { ...character.hp, current: 1 } });
    expect(hasRemainingTurnPlay(hurt, state)).toBe(true);
    expect(hasRemainingTurnPlay({ ...hurt, resources: { ...hurt.resources, spellSlots: {} } }, state)).toBe(false);
  });

  it('waits for a druid who can still change shape', () => {
    const { state, character } = openFight(makeHero('druid', 2), ['fire-giant']);
    const caster = spent({ ...character, resources: { ...character.resources, spellSlots: {} } });
    expect(caster.resources.wildShapeUsesRemaining).toBeGreaterThan(0);
    expect(hasRemainingTurnPlay(caster, state)).toBe(true);
  });

  it('does not wait for a rage that heavy armour smothers', () => {
    const { state, character } = openFight(
      makeHero('barbarian', 3, {
        equipped: { mainHand: { itemId: 'greataxe' }, offHand: null, armor: { itemId: 'plate-armor' } },
      }),
      ['fire-giant'],
    );
    expect(hasRemainingTurnPlay(spent(character), state)).toBe(false);
  });
});

describe('rage', () => {
  it('Relentless Rage holds two rounds longer from level 11', () => {
    const at = (level: number) => {
      const { state, character } = openFight(makeHero('barbarian', level), ['fire-giant']);
      return useRage({ state, character }).character.resources.rageRoundsRemaining;
    };
    expect(at(10)).toBe(5);
    expect(at(11)).toBe(7);
  });
});

describe('wounds that keep working between turns', () => {
  afterEach(() => _clearTestMonsters());

  /** From the foe's turn into the hero's, where bleeding, burning and the beast bite. */
  function heroTurnStart(fight: ReturnType<typeof openFight>) {
    const foesTurn = { ...fight.state, currentTurnIndex: fight.state.turnOrder.length - 1 };
    return endTurn(foesTurn, withResetActionEconomy(fight.character));
  }

  for (const [name, wound] of [
    ['bleeding', { bleedTurnsRemaining: 2, bleedDamagePerTurn: 50 }],
    ['burning', { burnTurnsRemaining: 2, burnDamagePerTurn: 50 }],
  ] as const) {
    it(`a foe that dies ${name} counts as defeated`, () => {
      useMetaStore.setState({ monsterDefeats: {} });
      const fight = openFight(makeHero('fighter', 3), ['goblin']);
      const after = heroTurnStart({ ...fight, state: patchFoe(fight.state, 0, wound) });
      expect(after.state.status).toBe('player-victory');
      expect(useMetaStore.getState().monsterDefeats.goblin).toBe(1);
    });
  }

  it('a foe the spirit beast kills counts as defeated', () => {
    useMetaStore.setState({ monsterDefeats: {} });
    const fight = openFight(makeHero('druid', 13), ['goblin']);
    const character = {
      ...fight.character,
      resources: { ...fight.character.resources, spiritBeastTurnsRemaining: 2, spiritBeastDamagePerTurn: 50 },
    };
    expect(heroTurnStart({ ...fight, character }).state.status).toBe('player-victory');
    expect(useMetaStore.getState().monsterDefeats.goblin).toBe(1);
  });

  it('a boss ward holds against a wound too, and the log tells the true number', () => {
    _setTestMonster({
      ...getMonster('fire-giant'),
      id: 'warded-giant',
      gate: { whileAddAlive: 'goblin', damageTakenPct: 0.1, wardLabel: 'kill the goblin' },
    });
    const fight = openFight(makeHero('fighter', 3), ['warded-giant', 'goblin']);
    const before = foes(fight.state)[0].instance.hp.current;
    const state = patchFoe(fight.state, 0, { bleedTurnsRemaining: 2, bleedDamagePerTurn: 50 });
    const after = heroTurnStart({ ...fight, state });
    expect(foes(after.state)[0].instance.hp.current).toBe(before - 5);
    expect(after.state.log.some((e) => e.kind === 'damage' && /\b5\b/.test(e.text))).toBe(true);
  });
});
