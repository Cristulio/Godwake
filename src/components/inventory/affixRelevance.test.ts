import { describe, it, expect } from 'vitest';
import { dimReason } from './affixRelevance';
import { getAffix } from '../../content/items';
import { characterAffixMods } from '../../engine/items/affixMods';
import { spellAttackBonus, spellDamageBonus, spellSaveDC } from '../../engine/combat/spells/helpers';
import { createCharacter } from '../../engine/character/initialize';
import { presetCreationInput } from '../../engine/character/defaultCharacter';
import type { Character } from '../../types/character';
import type { ClassId } from '../../schemas/ids';
import type { ItemRef } from '../../schemas/item';

function hero(classId: ClassId, subclassId: string | null = null, level = 5): Character {
  return { ...createCharacter({ id: classId, ...presetCreationInput(classId) }), subclassId, level };
}
const dim = (affixId: string, c: Character, ref?: ItemRef) => dimReason(getAffix(affixId).modifiers, c, ref);

describe('dimReason', () => {
  it('says weapon bonuses only help weapon attacks, to a wizard', () => {
    for (const id of ['cruel', 'honed', 'bloodletting', 'mending', 'vampiric', 'leeching']) {
      expect(dim(id, hero('wizard')), id).toBe('dimmedWeaponOnly');
      expect(dim(id, hero('fighter')), id).toBeNull();
    }
  });

  it('keeps weapon bonuses bright for casters who hit with claws or a lute', () => {
    expect(dim('cruel', hero('druid', 'circle-of-the-moon'))).toBeNull();
    expect(dim('cruel', hero('bard', 'lore'))).toBeNull();
  });

  it('keeps crit range bright for a wizard, whose rays roll to hit', () => {
    expect(dim('keen', hero('wizard'))).toBeNull();
  });

  it('dims spell bonuses for whoever has no spells to use them on', () => {
    for (const id of ['arcane', 'archmage', 'soulthirst', 'runic']) {
      expect(dim(id, hero('fighter')), id).toBe('dimmedNoUse');
      for (const caster of ['wizard', 'druid', 'bard', 'paladin'] as const) {
        expect(dim(id, hero(caster)), `${id} ${caster}`).toBeNull();
      }
    }
    // A Valor bard fights with a blade and still casts.
    expect(dim('arcane', hero('bard', 'valor'))).toBeNull();
    expect(dim('lucid', hero('druid'))).toBe('dimmedNoUse');
    expect(dim('lucid', hero('wizard'))).toBeNull();
  });

  it('dims a class bonus for every other class', () => {
    for (const [id, owner] of [['furious', 'barbarian'], ['quarry', 'ranger'], ['shadowed', 'rogue']] as const) {
      expect(dim(id, hero(owner)), id).toBeNull();
      expect(dim(id, hero('fighter')), id).toBe('dimmedNoUse');
    }
  });

  it('dims the off-hand bonus until the hero can hold two weapons', () => {
    expect(dim('paired', hero('fighter'))).toBe('dimmedNoUse');
    expect(dim('paired', hero('fighter', 'battle-master'))).toBeNull();
  });

  it('dims lifesteal on a two-hander held in the off hand', () => {
    const axe: ItemRef = {
      itemId: 'greataxe',
      rolled: { baseId: 'greataxe', rarity: 'green', affixes: ['vampiric'], name: 'x' },
    };
    const c = hero('barbarian', 'berserker');
    expect(dim('vampiric', { ...c, equipped: { ...c.equipped, offHand: axe } }, axe)).toBe('dimmedNoUse');
    expect(dim('vampiric', { ...c, equipped: { ...c.equipped, mainHand: axe, offHand: null } }, axe)).toBeNull();
  });

  it('never dims armour, temporary HP or resistances', () => {
    for (const id of ['warded', 'stalwart', 'pristine', 'stoneblood', 'salamander', 'graveward']) {
      expect(dim(id, hero('wizard')), id).toBeNull();
      expect(dim(id, hero('fighter')), id).toBeNull();
    }
  });

  it('dims nothing without a hero', () => {
    expect(dimReason(getAffix('cruel').modifiers, null)).toBeNull();
  });

  it('agrees with the spell numbers the engine computes', () => {
    const wear = (c: Character, affixId: string): Character => ({
      ...c,
      equipped: {
        ...c.equipped,
        ring1: { itemId: 'iron-ring', rolled: { baseId: 'iron-ring', rarity: 'green', affixes: [affixId], name: 'x' } },
      },
    });
    const wizard = hero('wizard');
    expect(spellSaveDC(wear(wizard, 'arcane')) - spellSaveDC(wizard)).toBe(1);
    expect(spellDamageBonus(wear(wizard, 'archmage')) - spellDamageBonus(wizard)).toBe(2);
    expect(spellAttackBonus(wear(wizard, 'lucid')) - spellAttackBonus(wizard)).toBe(1);
    expect(characterAffixMods(wear(wizard, 'runic')).bonusSpellSlotsL1).toBe(1);
  });
});
