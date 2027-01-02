import type { CombatState } from '../../types/combat';
import { foeOutfit } from './wardrobe';

let card: boolean | null = null;

/** Whether this fight happens on the new stage. It needs a wide window, a graphics card and a body for everyone in it. */
export function hasStage(state: Pick<CombatState, 'combatants'>): boolean {
  card ??= !!document.createElement('canvas').getContext('webgl2');
  if (!card || !window.matchMedia('(min-width: 1024px)').matches) return false;
  return state.combatants.every((c) => c.kind !== 'monster' || foeOutfit(c.instance.defId) !== null);
}
