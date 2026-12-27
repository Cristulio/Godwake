import { useState } from 'react';
import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';

/** How long a die tumbles before its result shows, at 1x speed. */
export const DIE_SETTLE_MS = 460;

interface Snapshot {
  character: Character;
  state: CombatState;
}

/**
 * The engine resolves a swing in one step, but the player should only see the
 * wound once the die has stopped. While an attack's die is still tumbling this
 * returns the moment before it; `settle` lets the outcome through.
 */
export function useStagedCombat(character: Character, state: CombatState) {
  const attackId = state.lastAttack?.id;
  const [settledId, setSettledId] = useState(attackId);
  const [held, setHeld] = useState<Snapshot>({ character, state });
  const rolling = attackId !== undefined && attackId !== settledId;

  if (!rolling && (held.character !== character || held.state !== state)) {
    setHeld({ character, state });
  }
  return {
    rolling,
    shown: rolling ? held : { character, state },
    settle: () => setSettledId(attackId),
  };
}
