import type { Character } from '../../../types/character';
import { hasPower, type Power } from '../../items/worn';

const REST_OF_THE_ATTACKS = 1.5;
/** Wardstone of the Unbroken: the share of the hero's HP that one hit can take. */
const HIT_MOST = 0.33;

/** The most damage one hit can do to this hero. */
export const mostFromOneHit = (character: Readonly<Character>): number =>
  hasPower(character, 'wardstone-of-the-unbroken') ? Math.floor(character.hp.max * HIT_MOST) : Infinity;

/** What the hero wears against himself: more damage from the attacks after the first, and from a crit. */
export function sharpen(character: Readonly<Character>, raw: number, { isAttack, crit }: { isAttack: boolean; crit: boolean }): { raw: number; by: Power[] } {
  const by: Power[] = [];
  let times = 1;
  if (isAttack && hasPower(character, 'fencers-coat')) {
    times *= REST_OF_THE_ATTACKS;
    by.push('fencers-coat');
  }
  if (crit && hasPower(character, 'crown-of-bad-ideas')) {
    times *= 3;
    by.push('crown-of-bad-ideas');
  }
  return { raw: Math.round(raw * times), by };
}
