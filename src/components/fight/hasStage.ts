import type { CombatState } from '../../types/combat';
import { foeOutfit } from './wardrobe';

/** The chapters whose whole cast has a body. The others keep the old fights until theirs is complete, so the two styles never mix inside a chapter. */
const DRAWN = new Set([1]);
let card: boolean | null = null, quick: boolean | null = null;
const webgl = () => document.createElement('canvas').getContext('webgl2');

/** Whether there is a real graphics card. Without one the processor can still draw a fight, but the other screens are better off with a still. */
export function hasQuickCard(): boolean {
  if (quick !== null) return quick;
  const gl = webgl(), named = gl?.getExtension('WEBGL_debug_renderer_info');
  quick = !!gl && !/swiftshader|llvmpipe|softpipe|basic render|software/i.test(String(gl.getParameter(named ? named.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return quick;
}

/** From now on every fight is an old one: the card failed in the middle of something. */
export const loseCard = (): void => void (card = false);

/** Phones and narrow windows, where the card has better things to do. */
export const isWide = (): boolean => window.matchMedia?.('(min-width: 1024px)').matches ?? false;

/** Whether this fight happens on the new stage. It needs a wide window and a graphics card. */
export function hasStage(chapter: number, state: Pick<CombatState, 'combatants'>): boolean {
  if (!DRAWN.has(chapter)) return false;
  card ??= !!webgl();
  if (!card || !isWide()) return false;
  return state.combatants.every((c) => c.kind !== 'monster' || foeOutfit(c.instance.defId) !== null);
}
