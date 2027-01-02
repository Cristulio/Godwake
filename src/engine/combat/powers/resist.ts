import type { Character } from '../../../types/character';
import type { CombatState } from '../../../types/combat';
import type { RollResult } from '../../../types/dice';
import { hasPower } from '../../items/worn';
import { foeOf } from './memory';

/** Selene's Beacon: an enemy below half HP can't be missed. */
export function isInTheLight(state: CombatState, character: Readonly<Character>, id: string): boolean {
  const hp = foeOf(state, id)?.hp;
  return hp !== undefined && hp.current < hp.max / 2 && hasPower(character, 'selene-beacon');
}

/** Whether an enemy's d20 is enough to take only part of a spell's damage. */
export const resists = (state: CombatState, character: Readonly<Character>, id: string, save: RollResult, dc: number): boolean =>
  save.total >= dc && !isInTheLight(state, character, id);

/** A spell with a d20 of the hero's that hits whatever it shows. */
export const cannotMiss = (state: CombatState, character: Readonly<Character>, id: string): boolean =>
  state.spellInFlight?.first === true || isInTheLight(state, character, id);
