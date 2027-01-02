import { useSyncExternalStore } from 'react';
import type { CombatState } from '../../types/combat';
import { foeOutfit } from './wardrobe';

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
const WIDE = '(min-width: 1024px)';
export const isWide = (): boolean => window.matchMedia?.(WIDE).matches ?? false;

/** The same, for a screen that has to change when the window does. */
export const useWide = (): boolean =>
  useSyncExternalStore((change) => {
    const query = window.matchMedia?.(WIDE);
    query?.addEventListener?.('change', change);
    return () => query?.removeEventListener?.('change', change);
  }, isWide);

/** Whether this fight happens on the new stage. It needs a wide window, a graphics card and a body for everyone in it. */
export function hasStage(state: Pick<CombatState, 'combatants'>): boolean {
  card ??= !!webgl();
  if (!card || !isWide()) return false;
  return state.combatants.every((c) => c.kind !== 'monster' || foeOutfit(c.instance.defId) !== null);
}
