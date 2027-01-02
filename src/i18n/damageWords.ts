import { t } from '.';

/** The word for a kind of damage. */
export const damageWord = (type: string): string => t(`combat.dmg.${type}`);

/** The same word as it follows "damage" in a sentence: Spanish says "daño cortante" but "daño de fuego". */
export const damageOf = (type: string): string => t(`combat.dmgOf.${type}`);
