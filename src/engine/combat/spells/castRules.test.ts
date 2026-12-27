import { describe, expect, it } from 'vitest';
import { foes, makeHero, openFight, patchFoe } from '../../../test/fight';
import type { Character } from '../../../types/character';
import type { ItemRef } from '../../../schemas/item';
import { castSpell } from './dispatch';

const knowing = (hero: Character, spellId: string, level: number): Character => ({
  ...hero,
  resources: { ...hero.resources, knownSpells: [spellId], spellSlots: { [level]: 1 } },
});

describe('a spell that does not happen', () => {
  it('keeps the slot and the action when the target is already dead', () => {
    for (const [classId, spellId, slot] of [
      ['wizard', 'magic-missile', 1],
      ['wizard', 'scorching-ray', 2],
      ['wizard', 'force-lance', 4],
      ['wizard', 'unmake', 9],
      ['bard', 'bard-hold-person', 2],
    ] as const) {
      const fight = openFight(knowing(makeHero(classId, 17), spellId, slot), ['goblin', 'goblin']);
      const state = patchFoe(fight.state, 0, { hp: { current: 0, max: 7, temp: 0 } });
      const cast = castSpell({ ...fight, state, spellId, targetId: foes(state)[0].id });
      expect(cast.cast, spellId).toBe(false);
      expect(cast.character, spellId).toBe(fight.character);
      expect(cast.state, spellId).toBe(state);
    }
  });

  it('keeps the blessings when the wards are sealed', () => {
    const hero = knowing(makeHero('wizard', 5, { blessings: ['helms-bulwark'] }), 'lightning-bolt', 3);
    const fight = openFight(hero, ['goblin'], { twistId: 'sealed-wards' });
    const cast = castSpell({ ...fight, spellId: 'lightning-bolt', targetId: 'nobody' });
    expect(cast.cast).toBe(false);
    expect(cast.character).toBe(fight.character);
  });
});

describe('spells several books share', () => {
  it('hit with the caster\'s own ability', () => {
    for (const [classId, spellId, slot, ability] of [
      ['bard', 'sphere-of-discord', 4, 'cha'],
      ['bard', 'dirge-of-despair', 5, 'cha'],
      ['bard', 'feeblemind', 8, 'cha'],
      ['paladin', 'searing-light', 4, 'cha'],
      ['wizard', 'force-lance', 4, 'int'],
    ] as const) {
      const damage = (score: number) => {
        const hero = knowing(makeHero(classId, 17), spellId, slot);
        const fight = openFight(
          { ...hero, baseAbilityScores: { ...hero.baseAbilityScores, [ability]: score } },
          ['fire-giant'],
        );
        const state = patchFoe(fight.state, 0, { ac: 1, hp: { current: 900, max: 900, temp: 0 } });
        const cast = castSpell({ ...fight, state, spellId, targetId: foes(state)[0].id });
        return 900 - foes(cast.state)[0].instance.hp.current;
      };
      expect(damage(18) - damage(10), spellId).toBe(4);
    }
  });
});

describe('Blur', () => {
  it('never shortens the veil an illusionist already wears', () => {
    const fight = openFight(knowing(makeHero('wizard', 5, { subclassId: 'illusion' }), 'blur', 2), ['goblin']);
    expect(fight.character.resources.blurRoundsRemaining).toBe(99);
    const cast = castSpell({ ...fight, spellId: 'blur' });
    expect(cast.character.resources.blurRoundsRemaining).toBe(99);
  });
});

describe('gear that heals each turn', () => {
  const mended = (spellId: string, slot: number, worn: boolean) => {
    const hero = knowing(makeHero('wizard', 5), spellId, slot);
    const itemId = hero.equipped.mainHand!.itemId;
    const mainHand: ItemRef = { itemId, rolled: { baseId: itemId, rarity: 'green', affixes: worn ? ['mending'] : [], name: 'Staff' } };
    const fight = openFight({ ...hero, equipped: { ...hero.equipped, mainHand } }, ['goblin']);
    return castSpell({ ...fight, spellId, targetId: foes(fight.state)[0].id }).state.playerRegenStacks ?? 0;
  };

  it('starts when a spell hurts an enemy', () => {
    expect(mended('magic-missile', 1, true)).toBe(3);
  });

  it('stays quiet without the gear, and on a spell that hurts nobody', () => {
    expect(mended('magic-missile', 1, false)).toBe(0);
    expect(mended('mirror-image', 2, true)).toBe(0);
  });
});
