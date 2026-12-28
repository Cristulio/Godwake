import type { Character } from '../../types/character';

/** What End turn does, which depends on whether another turn of yours is waiting. */
export const endNote = (c: Character) => ((c.resources.extraTurnsRemaining ?? 0) > 0 ? 'fight.endNoteAgain' : 'fight.endNote');
