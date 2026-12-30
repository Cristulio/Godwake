import { describe, expect, it } from 'vitest';
import en from '../../i18n/locales/en/fight.json';
import es from '../../i18n/locales/es/fight.json';
import { applyPlayerCondition } from '../../engine/combat/playerConditions';
import { accuracy, spellOutlook, threat } from './cardDamage';
import { openTrialFight, trialHero } from './trialFights';
import { wear } from './outlook';

const open = (id: 'fighter' | 'wizard') => openTrialFight(trialHero(id), 0, 'exact');
const foes = (state: ReturnType<typeof open>['state']) => state.combatants.flatMap((c) => (c.kind === 'monster' ? [c] : []));

describe('what the fight says is what the rules do', () => {
  it('poison: rolls twice and keeps the worse, and says the same before and after it lands', () => {
    const { state, character } = open('fighter'), [goblin] = foes(state);
    const odds = accuracy(character, state, goblin.id, 'poisoned')!;
    expect(odds.now).toBe(Math.round((odds.was / 100) ** 2 * 100));
    const ill = applyPlayerCondition(character, { name: 'poisoned', rounds: 3 });
    expect(accuracy(ill, state, goblin.id, 'poisoned')).toEqual(odds);
  });

  it('the chance of being poisoned is the chance of failing the save', () => {
    const { state, character } = open('fighter'), cur = foes(state).find((c) => c.instance.defId === 'plaguebound-cur')!;
    const breath = { ...cur.instance, intent: { kind: 'debuff', actionKind: 'debuff', actionName: 'Plague Breath', condition: 'poisoned' } as const };
    expect(threat(character, breath)?.chance).toBe(40);
    expect(threat(character, { ...cur.instance, intent: { kind: 'attack', actionKind: 'attack', actionName: 'Rotten Bite' } })).toBeNull();
  });

  it('a spell for everybody is told for one: all of it, and half if they resist', () => {
    const { state, character } = open('wizard'), it = spellOutlook(character, state, 'burning-hands', foes(state)[0].id)!;
    expect(it.kind).toBe('save');
    expect(it.otherwise[1]).toBe(Math.floor(it.damage[1] / 2));
  });

  it('what is replaced goes in the bag', () => {
    const hero = trialHero('fighter'), old = hero.equipped.armor!.itemId, now = wear(hero, 'widows-plate');
    expect(now.equipped.armor?.itemId).toBe('widows-plate');
    expect(now.inventory.map((i) => i.itemId)).toContain(old);
  });

  it('no vague words', () => {
    expect(JSON.stringify([en.card, en.why, en.planNote])).not.toMatch(/harder|easier|more often|less often|weaker|may /i);
    expect(JSON.stringify([es.card, es.why, es.planNote])).not.toMatch(/más difícil|más fácil|más a menudo|más débil|puede que/i);
  });
});
