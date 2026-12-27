import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { ItemLines } from './ItemLines';
import { createCharacter } from '../../engine/character/initialize';
import { presetCreationInput } from '../../engine/character/defaultCharacter';
import { setPieceRef } from '../../engine/items/setGear';
import { getSetPiece } from '../../content/sets';
import type { Character } from '../../types/character';
import type { ClassId } from '../../schemas/ids';
import type { ItemRef } from '../../schemas/item';

const hero = (classId: ClassId): Character => createCharacter({ id: classId, ...presetCreationInput(classId) });
const rolled = (itemId: string, affixes: string[], enhancement = 0): ItemRef => ({
  itemId,
  rolled: { baseId: itemId, rarity: 'blue', affixes, enhancement, name: 'x' },
});

function show(itemRef: ItemRef, character: Character) {
  const { container } = render(<ItemLines itemRef={itemRef} character={character} />);
  const items = [...container.querySelectorAll('li')];
  return {
    lines: items.map((li) => li.textContent),
    dimmed: items.filter((li) => li.className.includes('opacity')).map((li) => li.textContent),
    notes: [...container.querySelectorAll('p')].map((p) => p.textContent),
  };
}

describe('ItemLines', () => {
  it('prints the real numbers of a two-hander, with nothing left to work out', () => {
    expect(show(rolled('greataxe', ['cruel', 'keen'], 1), hero('fighter'))).toEqual({
      lines: ['+1 to weapon attack rolls and weapon damage', '+3 weapon damage', '+2 crit range (18-20)'],
      dimmed: [],
      notes: [],
    });
  });

  it('adds the AC of the +N and of an affix into one line', () => {
    expect(show(rolled('shield', ['warded', 'stalwart'], 1), hero('fighter')).lines).toEqual(['+2 AC', '+2 AC at half HP or less']);
    expect(show(rolled('shield', ['warded']), hero('fighter')).lines).toEqual(['+1 AC']);
  });

  it('dims what the hero cannot use and says why once', () => {
    const wizard = show(rolled('iron-ring', ['savage', 'leeching', 'warding']), hero('wizard'));
    expect(wizard.dimmed).toEqual(['+1 weapon damage', 'Heal 3% of your weapon damage']);
    expect(wizard.notes).toEqual(['Dimmed lines only help weapon attacks.']);
    expect(show(rolled('iron-ring', ['arcane']), hero('fighter')).notes).toEqual([
      'Dimmed lines do nothing for you right now.',
    ]);
  });

  it('dims a set piece the same way', () => {
    const revenant = setPieceRef(getSetPiece('revenant-chain')!);
    expect(show(revenant, hero('wizard')).dimmed).toEqual(['Heal 5% of your weapon damage']);
    expect(show(revenant, hero('fighter')).dimmed).toEqual([]);
  });

  it('shows the bonus a weapon gives its own class', () => {
    expect(show({ itemId: 'longsword' }, hero('fighter')).lines).toEqual(['+1 damage in the hands of a Fighter']);
    expect(show({ itemId: 'longsword' }, hero('rogue')).lines).toEqual([]);
  });

  it('warns that an off-hand weapon lands half its damage bonus', () => {
    const dagger = rolled('dagger', ['cruel']);
    const rogue = hero('rogue');
    const holding = { ...rogue, equipped: { ...rogue.equipped, offHand: dagger } };
    expect(show(dagger, holding).notes).toEqual(['Off-hand hits get half of your weapon damage bonuses.']);
    expect(show(dagger, rogue).notes).toEqual([]);
  });
});
