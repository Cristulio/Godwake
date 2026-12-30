import type { ClassId } from '../../schemas/ids';
import type { SfxId } from '../../engine/audio';

export interface Opener {
  how: 'sword' | 'arrow' | 'spell' | 'pick';
  /** When the lock gives in and when the lid goes up, in ms. */
  hit: number;
  open: number;
  sounds: [at: number, sfx: SfxId][];
}

const SWORD: Opener = { how: 'sword', hit: 190, open: 430, sounds: [[0, 'swing_whoosh_blade'], [180, 'armor_clang']] };
const ARROW: Opener = { how: 'arrow', hit: 140, open: 400, sounds: [[0, 'swing_whoosh_bow'], [130, 'armor_clang']] };
const SPELL: Opener = { how: 'spell', hit: 330, open: 560, sounds: [[0, 'spell_arcane']] };
const PICK: Opener = { how: 'pick', hit: 430, open: 640, sounds: [[90, 'dice_clack'], [250, 'dice_clack'], [420, 'dice_settle']] };

/** How each class gets past a lock. It is only for show: it always works. */
export const openerOf = (classId: ClassId): Opener => ({ ranger: ARROW, wizard: SPELL, druid: SPELL, rogue: PICK, bard: PICK } as Partial<Record<ClassId, Opener>>)[classId] ?? SWORD;
