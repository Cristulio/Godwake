import { IN_WINDOW } from '../../desktop';
import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { foeOutfit, heroOutfit } from './wardrobe';

/** The website keeps the fights it has until the owner approves the new ones. While developing, `?stage` shows them. */
export const STAGE = IN_WINDOW || (import.meta.env.DEV && new URLSearchParams(window.location.search).has('stage'));
let card: boolean | null = null;

/** Whether everyone in this fight has a body for the new stage, and this computer can draw it. */
export function hasStage(chapter: number, character: Character, state: CombatState): boolean {
  if (!STAGE || chapter !== 1 || !window.matchMedia('(min-width: 1024px)').matches || heroOutfit(character) === null) return false;
  if (!state.combatants.every((c) => c.kind !== 'monster' || foeOutfit(c.instance.defId) !== null)) return false;
  card ??= !!document.createElement('canvas').getContext('webgl2');
  return card;
}
