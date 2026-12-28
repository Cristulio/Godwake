import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { foeOutfit, heroOutfit } from './wardrobe';

/** The game keeps the fights it has until the owner approves the new ones, tried apart in `Trial`. While developing, `?stage` puts them in a run. */
export const STAGE = import.meta.env.DEV && new URLSearchParams(window.location.search).has('stage');
let card: boolean | null = null;

/** Whether everyone in this fight has a body for the new stage, and this computer can draw it. */
export function hasStage(chapter: number, character: Character, state: CombatState): boolean {
  if (!STAGE || chapter !== 1 || !window.matchMedia('(min-width: 1024px)').matches || heroOutfit(character) === null) return false;
  if (!state.combatants.every((c) => c.kind !== 'monster' || foeOutfit(c.instance.defId) !== null)) return false;
  card ??= !!document.createElement('canvas').getContext('webgl2');
  return card;
}
