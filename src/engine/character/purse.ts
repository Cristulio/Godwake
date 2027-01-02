import { bardInspirationMax } from '../combat/bard';
import { isMartialClass, martialPoolMax } from '../combat/martialResource';
import { monkKiMax } from '../combat/monk';
import type { Character, ClassResources, SpellSlotLevel } from '../../types/character';
import { casterSpellSlots, rogueCunningActionMax } from './actions';

/** The highest slot this hero has used, no higher than `most`. */
export function bestSpentSlot(character: Readonly<Character>, most: SpellSlotLevel = 9): SpellSlotLevel | undefined {
  const full = casterSpellSlots(character) ?? {}, left = character.resources.spellSlots ?? {};
  for (let level = most; level >= 1; level--) {
    const at = level as SpellSlotLevel;
    if ((left[at] ?? 0) < (full[at] ?? 0)) return at;
  }
  return undefined;
}

export const hasSlots = (character: Readonly<Character>): boolean => Object.values(casterSpellSlots(character) ?? {}).some((n) => n > 0);

interface Points {
  field: 'martialPointsRemaining' | 'kiPointsRemaining' | 'inspirationDiceRemaining' | 'cunningActionUsesRemaining';
  /** What the screens call them, in the locale files. */
  name: 'resolve' | 'fury' | 'focus' | 'ki' | 'inspiration' | 'cunning';
  left: number;
  max: number;
}

/** The points a hero pays his moves with. */
export function pointsOf(character: Readonly<Character>): Points | undefined {
  const of = (field: Points['field'], name: Points['name'], max: number): Points => ({ field, name, left: (character.resources as ClassResources)[field] ?? 0, max });
  switch (character.classId) {
    case 'monk': return of('kiPointsRemaining', 'ki', monkKiMax(character));
    case 'rogue': return of('cunningActionUsesRemaining', 'cunning', rogueCunningActionMax(character));
    case 'bard': return of('inspirationDiceRemaining', 'inspiration', bardInspirationMax(character));
    default:
      if (!isMartialClass(character)) return undefined;
      return of('martialPointsRemaining', character.classId === 'barbarian' ? 'fury' : character.classId === 'ranger' ? 'focus' : 'resolve', martialPoolMax(character));
  }
}
