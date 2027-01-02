import { describe, expect, it } from 'vitest';
import { foes, patchFoe } from '../../../test/fight';
import { again, atHp, dice, enemiesAct, foe, hero, HIT, hpLeft, meet, MISS, sturdy, swing, wholeSet, type Moment } from '../../../test/powers';
import { chooseCombatAction, runAutoTurn } from '../actionPolicy';
import { damageComing } from '../attack/monsterIntent';
import { guard } from '../guard';
import { useConsumable } from '../useItem';
import { useWildShape as wildShape } from '../wildShape';

const choice = (m: Moment) => chooseCombatAction(m.state, m.character);
const spent = (m: Moment): Moment => ({ ...m, character: { ...m.character, resources: {} } });
const charge = { intent: { kind: 'windup' as const, actionKind: 'attack' as const, actionName: 'Long Lunge', imminent: true, damageMin: 15, damageMax: 36 }, pendingTelegraph: { actionKind: 'attack' as const, actionName: 'Long Lunge', resolveOnRound: 1 } };

describe('Auto with powers', () => {
  it('guards before a big swing with The Patient Man, and swings right after', () => {
    const m = spent(meet(sturdy(hero('fighter', 3, 'the-patient-man')), ['goblin'], [900]));
    expect(choice(m).kind).toBe('guard');
    expect(choice(spent(enemiesAct(guard(m), MISS))).kind).toBe('attack');
    expect(choice(spent(meet(sturdy(hero('fighter', 3)), ['goblin'], [900]))).kind).toBe('attack');
  });

  it('guards against a crowd with Low Door and with Briar Coat, never twice in a row', () => {
    for (const [classId, id] of [['fighter', 'low-door'], ['fighter', 'briar-coat']] as const) {
      const m = spent(meet(sturdy(hero(classId, 3, id)), ['goblin', 'goblin', 'goblin'], [900, 900, 900]));
      expect([id, choice(m).kind]).toEqual([id, 'guard']);
      expect([id, choice(spent(enemiesAct(guard(m), HIT))).kind]).toEqual([id, 'attack']);
    }
  });

  it('waits for the charged attack with Tollgate', () => {
    const m = spent(meet(sturdy(hero('fighter', 3, 'tollgate')), ['bandit-captain'], [900]));
    expect(choice(m).kind).toBe('attack');
    expect(choice({ ...m, state: patchFoe(m.state, 0, charge) }).kind).toBe('guard');
  });

  it('takes the free Guard after a kill', () => {
    const m = spent(swing(meet(sturdy(hero('fighter', 3, 'dead-mans-boots')), ['goblin', 'goblin'], [1, 900])));
    expect(choice(m).kind).toBe('guard');
  });

  it('leaves a lone weak enemy for later with The Tally, and takes two when it can', () => {
    const target = (hp: number[], level: number, ...worn: string[]) => {
      const m = spent(meet(sturdy(hero('fighter', level, ...worn)), hp.map(() => 'goblin'), hp));
      const action = choice(m);
      return action.kind === 'attack' ? foes(m.state).findIndex((f) => f.id === action.targetId) : action.kind;
    };
    expect(target([2, 900], 1)).toBe(0);
    expect(target([2, 900], 1, 'the-tally')).toBe(1);
    expect(target([2, 2, 900], 5, 'the-tally')).toBe(0);
  });

  it("drinks early with the Drunkard's Hat", () => {
    const at = (...worn: string[]) => {
      const m = meet({ ...sturdy(hero('fighter', 3, ...worn), 60), inventory: [{ itemId: 'potion-of-healing' }] }, ['goblin'], [900]);
      return choice(spent(atHp(m, 28))).kind;
    };
    expect([at(), at('drunkards-hat')]).toEqual(['attack', 'item']);
  });

  it('rings the Small Bell when a charged attack is about to hurt', () => {
    const m = atHp(meet(sturdy(hero('wizard', 3, 'small-bell'), 60), ['bandit-captain'], [900]), 40);
    expect(choice(m).kind).not.toBe('ring-bell');
    expect(choice({ ...m, state: patchFoe(m.state, 0, charge) }).kind).toBe('ring-bell');
  });

  it("stays on the enemy the Hunter's Eye picked, and moves on with Wandering Soles", () => {
    const eye = spent(meet(sturdy(hero('fighter', 1, 'hunters-eye')), ['goblin', 'bandit-captain']));
    expect(choice(eye)).toMatchObject({ kind: 'attack', targetId: foe(eye, 1).id });
    const soles = spent(enemiesAct(swing(meet(sturdy(hero('fighter', 1, 'wandering-soles')), ['goblin', 'goblin'], [800, 900])), MISS));
    expect(hpLeft(soles)[0]).toBeLessThan(800);
    expect(choice(soles)).toMatchObject({ kind: 'attack', targetId: foe(soles, 1).id });
  });

  it('turns into a beast to cast with the Greenmantle Vestments, and casts instead of clawing', () => {
    const druid = (pieces: number) => meet(sturdy(hero('druid', 5, ...wholeSet('greenmantle-vestments', pieces))), ['goblin'], [40]);
    expect(choice(druid(2)).kind).not.toBe('wild-shape');
    expect(choice(druid(3)).kind).toBe('wild-shape');
    const moon = (pieces: number) => {
      const m = again(wildShape(druid(pieces)));
      return choice({ ...m, character: { ...m.character, mechanics: { 'circle-of-the-moon': true }, resources: { ...m.character.resources, knownSpells: ['produce-flame'], spellSlots: {} } } });
    };
    expect(moon(2).kind).toBe('attack');
    expect(moon(3)).toMatchObject({ kind: 'cast', spellId: 'produce-flame' });
  });

  it('uses what a set gives', () => {
    const paladin = atHp(meet(sturdy(hero('paladin', 5, ...wholeSet('oathbound-regalia'))), ['goblin'], [900]), 90);
    const tired = { ...paladin, character: { ...paladin.character, actionEconomy: { ...paladin.character.actionEconomy, bonusActionUsed: true } } };
    expect(choice(tired).kind).toBe('lay-on-hands');
    const ranger = meet(sturdy(hero('ranger', 5, ...wholeSet('wolfpack-kit'))), ['goblin', 'goblin'], [900, 900]);
    const marked = { ...again(ranger), state: { ...ranger.state, huntersMarkTargetId: foe(ranger, 0).id } };
    expect(choice(marked)).toEqual({ kind: 'hunters-mark', targetId: foe(ranger, 1).id });
  });
});

describe('Auto when what is coming could kill', () => {
  const hits = (damageMax: number) => ({ intent: { kind: 'attack' as const, actionKind: 'attack' as const, actionName: 'Claw', damageMin: 1, damageMax } });
  /** A paladin with 105 HP at most, and two enemies that announce this much between them. */
  const paladin = (hp: number, coming: number, { potions = [], pool = 0 }: { potions?: string[]; pool?: number } = {}) => {
    const m = atHp(meet({ ...sturdy(hero('paladin', 11), 105), inventory: potions.map((itemId) => ({ itemId })) }, ['goblin', 'goblin'], [900, 900]), hp);
    const state = [0, 1].reduce((s, i) => patchFoe(s, i, hits(coming / 2)), m.state);
    return { state, character: { ...m.character, resources: { ...m.character.resources, layOnHandsRemaining: pool } } };
  };
  const drinks = (m: Moment) => { const a = choice(m); return a.kind === 'item' ? m.character.inventory[a.inventoryIndex].itemId : a.kind; };

  it('drinks a healing potion well above a third of its HP, if that is what keeps it alive', () => {
    expect(drinks(paladin(70, 94, { potions: ['potion-of-healing'] }))).toBe('potion-of-healing');
    expect(drinks(paladin(70, 60, { potions: ['potion-of-healing'] }))).not.toBe('potion-of-healing');
  });

  it('uses Lay on Hands first, because it comes back with a rest', () => {
    expect(drinks(paladin(80, 94, { potions: ['potion-of-healing'], pool: 40 }))).toBe('lay-on-hands');
    // 20 HP wouldn't be enough here.
    expect(drinks(paladin(70, 94, { potions: ['potion-of-healing'], pool: 40 }))).toBe('potion-of-healing');
  });

  it('takes the Potion of Stone in any fight, when halving the damage is the only way out', () => {
    expect(drinks(paladin(50, 94, { potions: ['potion-of-healing', 'potion-of-stone'] }))).toBe('potion-of-stone');
  });

  it('a barbarian rages first, which halves the damage without drinking anything', () => {
    const m = atHp(meet({ ...sturdy(hero('barbarian', 5), 105), inventory: [{ itemId: 'potion-of-healing' }] }, ['goblin'], [900]), 50);
    const danger = { ...m, state: patchFoe(m.state, 0, hits(60)) };
    expect(choice(danger).kind).toBe('rage');
    expect(drinks({ ...danger, character: { ...danger.character, resources: { ...danger.character.resources, rageChargesRemaining: 0 } } })).toBe('potion-of-healing');
  });

  it('the plans on the screen change at once with the Potion of Stone, also for a hero without items', () => {
    const m = meet({ ...hero('fighter', 3), inventory: [{ itemId: 'potion-of-stone' }] }, ['goblin']), before = foe(m).intent!.damageMax!;
    expect(foe(useConsumable({ roller: dice(HIT), ...m }, 0)).intent!.damageMax).toBeLessThanOrEqual(Math.ceil(before / 2));
  });

  it('takes the best there is when nothing makes it safe', () => {
    expect(drinks(paladin(40, 94, { potions: ['potion-of-healing'] }))).toBe('potion-of-healing');
    expect(drinks(paladin(40, 94))).not.toBe('potion-of-healing');
  });

  it('does not waste one that would heal next to nothing, nor one on an enemy that is about to fall', () => {
    expect(drinks(paladin(104, 200, { potions: ['potion-of-healing'] }))).not.toBe('potion-of-healing');
    const m = paladin(70, 94, { potions: ['potion-of-healing'] });
    const last = { ...m, state: patchFoe(patchFoe(m.state, 1, { hp: { max: 900, current: 0, temp: 0 } }), 0, { ...hits(94), hp: { max: 900, current: 5, temp: 0 } }) };
    expect(drinks(last)).not.toBe('potion-of-healing');
  });

  it('an enemy about to fall is still a danger when there is no attack left', () => {
    const m = paladin(70, 94, { potions: ['potion-of-healing'] });
    const last = { state: patchFoe(patchFoe(m.state, 1, { hp: { max: 900, current: 0, temp: 0 } }), 0, { ...hits(94), hp: { max: 900, current: 5, temp: 0 } }), character: { ...m.character, actionEconomy: { ...m.character.actionEconomy, actionUsed: true } } };
    expect(drinks(last)).toBe('potion-of-healing');
  });

  it.each(['paralyzed', 'restrained'] as const)('an enemy that is %s is no danger: it loses its turn', (name) => {
    const m = paladin(20, 94, { potions: ['potion-of-healing', 'potion-of-stone'], pool: 40 });
    const held = { conditions: [{ name, duration: { kind: 'rounds' as const, value: 2 } }], intent: undefined };
    const safe = { ...m, character: { ...m.character, hp: { max: 20, current: 20, temp: 0 } }, state: patchFoe(patchFoe(m.state, 0, held), 1, held) };
    expect(['item', 'lay-on-hands']).not.toContain(choice(safe).kind);
    expect(damageComing(patchFoe(m.state, 0, { conditions: held.conditions }))).toBe(47);
  });

  it('a hero against two that hit for 47 each no longer falls with the bag full', () => {
    const m = paladin(70, 94, { potions: Array(5).fill('potion-of-healing'), pool: 37 });
    const after = runAutoTurn(dice(MISS), m.state, m.character).character;
    expect(after.hp.current).toBeGreaterThan(94);
  });
});

describe('Auto and potions', () => {
  const holding = (potion: string, rank?: 'elite' | 'boss', hp = 200) => {
    const m = spent(atHp(meet({ ...sturdy(hero('fighter', 3)), inventory: [{ itemId: potion }] }, ['goblin'], [900]), hp));
    return choice({ ...m, state: patchFoe(m.state, 0, { rank }) }).kind;
  };

  it('heals when it is low, and not for a scratch', () => {
    expect([holding('potion-of-healing', undefined, 40), holding('potion-of-healing', undefined, 190)]).toEqual(['item', 'attack']);
  });

  it('keeps the special ones for an elite or a boss', () => {
    expect([holding('potion-of-strength', 'boss'), holding('potion-of-strength', 'elite'), holding('potion-of-strength')]).toEqual(['item', 'item', 'attack']);
    expect([holding('potion-of-clarity', 'boss'), holding('potion-of-clarity')]).toEqual(['item', 'attack']);
  });
});
