import type { CombatState } from '../../types/combat';
import { foeOutfit } from './wardrobe';

/** The chapters whose whole cast has a body. The others keep the old fights until theirs is complete, so the two styles never mix inside a chapter. */
const DRAWN = new Set([1]);
let card: boolean | null = null;
/** Whether this computer can draw the new figures. */
export const hasCard = (): boolean => (card ??= !!document.createElement('canvas').getContext('webgl2'));

/** Whether this fight happens on the new stage. It needs a wide window and a graphics card. */
export function hasStage(chapter: number, state: Pick<CombatState, 'combatants'>): boolean {
  if (!DRAWN.has(chapter)) return false;
  if (!hasCard() || !window.matchMedia('(min-width: 1024px)').matches) return false;
  return state.combatants.every((c) => c.kind !== 'monster' || foeOutfit(c.instance.defId) !== null);
}
