import { useState } from 'react';
import { t } from '../../i18n';
import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';

/** How long a die tumbles before its result shows, at 1x speed. */
export const DIE_SETTLE_MS = 460;

interface Snapshot {
  character: Character;
  state: CombatState;
}

/** The fight before the bow's free shot, which the rules resolve while they set the fight up. Null once the hero has done anything else. */
export function beforeOpeningShot(character: Character, state: CombatState): CombatState | null {
  const { lastAttack: shot, attackEvents: batch, round, log } = state;
  if (shot?.attackerKind !== 'player' || round !== 1 || state.turnOrder[0] !== 'player' || state.currentTurnIndex !== 0) return null;
  if (state.playerAttacksThisTurn || character.actionEconomy.actionUsed || character.actionEconomy.bonusActionUsed) return null;
  const shots = batch?.some((e) => e.id === shot.id) ? batch : [shot];
  const wound = (name: string) => shots.reduce((sum, e) => sum + (e.targetName === name ? (e.damageDealt ?? 0) : 0), 0);
  const told = log.findLastIndex((l) => l.text === t('combat.log.openingVolley', { name: character.name }));
  return {
    ...state,
    combatants: state.combatants.map((c) =>
      c.kind === 'monster' ? { ...c, instance: { ...c.instance, hp: { ...c.instance.hp, current: Math.min(c.instance.hp.max, c.instance.hp.current + wound(c.instance.displayName)) } } } : c,
    ),
    log: told < 0 ? log : log.slice(0, told + 1),
    status: 'active',
    lastAttack: undefined,
    attackEvents: undefined,
    spellEffectEvent: undefined,
    spellEffectCounter: undefined,
    powerEvent: undefined,
  };
}

/**
 * The engine resolves a swing in one step, but the player should only see the
 * wound once the die has stopped. While an attack's die is still tumbling this
 * returns the moment before it; `settle` lets the outcome through. The shot that
 * opens a fight waits for `begun`: until then it is `pending` and nothing rolls.
 */
export function useStagedCombat(character: Character, state: CombatState, begun = true) {
  const attackId = state.lastAttack?.id;
  const [opening] = useState(() => beforeOpeningShot(character, state));
  const [settledId, setSettledId] = useState(opening ? undefined : attackId);
  const [held, setHeld] = useState<Snapshot>({ character, state: opening ?? state });
  const pending = attackId !== undefined && attackId !== settledId;

  if (!pending && (held.character !== character || held.state !== state)) {
    setHeld({ character, state });
  }
  return {
    opening: opening !== null,
    pending,
    rolling: pending && (begun || opening === null),
    shown: pending ? held : { character, state },
    settle: () => setSettledId(attackId),
  };
}
