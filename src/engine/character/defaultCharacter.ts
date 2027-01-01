import type { Character } from '../../types/character';
import type { AbilityScores } from '../../types/abilities';
import type { ClassId, RaceId } from '../../schemas/ids';
import type { ItemRef } from '../../schemas/item';
import { getClass } from '../../content/classes';
import { createCharacter, STANDARD_ARRAY } from './initialize';
import { getLocalized } from '../../i18n';

export interface CharacterCreationInput {
  name: string;
  raceId: RaceId;
  classId: ClassId;
  baseAbilityScores: AbilityScores;
}

interface StartingKit {
  hands: [main: string | null, off?: string];
  armor?: string;
  /** The ones who can't take a blow start with more to drink. */
  potions: number;
  gold: number;
}

/** What each hero starts with: plain gear, without powers. A monk has bare hands, and a barbarian bare skin. */
const KITS: Partial<Record<ClassId, StartingKit>> = {
  fighter: { hands: ['longsword', 'shield'], armor: 'leather-armor', potions: 2, gold: 25 },
  rogue: { hands: ['rapier'], armor: 'leather-armor', potions: 2, gold: 15 },
  wizard: { hands: ['quarterstaff'], potions: 3, gold: 20 },
  barbarian: { hands: ['greataxe'], potions: 2, gold: 20 },
  druid: { hands: ['sickle'], armor: 'leather-armor', potions: 3, gold: 20 },
  monk: { hands: [null], potions: 2, gold: 15 },
  bard: { hands: ['war-lute'], armor: 'leather-armor', potions: 3, gold: 20 },
  paladin: { hands: ['longsword', 'shield'], armor: 'chain-mail', potions: 2, gold: 25 },
  ranger: { hands: ['longbow'], armor: 'leather-armor', potions: 2, gold: 15 },
};

/**
 * Builds the character from the player's character-creation choices and
 * outfits them with their class's starting kit. New lives wear no quirks
 * until they fall — the soul earns no marks before its first death.
 */
export function buildPlayerCharacter(input: CharacterCreationInput): Character {
  const { hands: [main, off], armor, potions, gold } = KITS[input.classId] ?? { hands: [null], potions: 0, gold: 10 };
  const plain = (itemId: string | null | undefined): ItemRef | null => (itemId ? { itemId } : null);
  return {
    ...createCharacter({
      id: 'player-1',
      name: input.name,
      raceId: input.raceId,
      classId: input.classId,
      baseAbilityScores: input.baseAbilityScores,
    }),
    inventory: Array.from({ length: potions }, () => ({ itemId: 'potion-of-healing' })),
    equipped: { mainHand: plain(main), offHand: plain(off), helm: null, armor: plain(armor), boots: null },
    goldInPocket: gold,
    quirks: [],
  };
}

/**
 * The fixed, pre-made character for a class. Selection model (Slay-the-Spire
 * "pick a character"): name, race, and ability block come straight from the
 * class preset — no point-buy, no assignment. Picking a class IS choosing this
 * character.
 */
export function presetCreationInput(classId: ClassId): CharacterCreationInput {
  const preset = getClass(classId).preset;
  if (!preset) {
    throw new Error(`Class ${classId} has no character preset to select.`);
  }
  return {
    // Bake the locale-correct hero name (es players get e.g. "Sir Ladrillo").
    // No-op in English / under sims, where it falls back to the preset name.
    name: getLocalized('classes', classId, 'characterName', preset.characterName),
    raceId: preset.recommendedRaceId,
    classId,
    baseAbilityScores: { ...preset.abilityScores },
  };
}

/**
 * Overlay the soul/account-level progress that survives a hub character swap
 * onto a freshly-built vessel. Renown is the only persistent currency; the
 * rest are Druid Grove permanent-upgrade payloads baked onto the character at
 * purchase. Quirks are soul marks and ride along — a swap is not a death, so
 * they are not rerolled. The Grove ledger + renown gates live in metaStore and
 * are untouched; only these baked character fields move to the new body. HP is
 * recomputed to the fresh L1 ceiling plus the permanent HP bonus so the hub
 * reads the same number `startDelve` will rebuild on descent.
 */
export function carrySoulProgress(fresh: Character, soul: Character): Character {
  const permanentHp = soul.permanentBonuses?.hp ?? 0;
  const max = fresh.hp.max + permanentHp;
  return {
    ...fresh,
    renown: soul.renown,
    quirks: soul.quirks,
    permanentBonuses: soul.permanentBonuses,
    powerRelics: soul.powerRelics,
    permanentFirstAttackDamage: soul.permanentFirstAttackDamage,
    permanentWoundedTargetDamage: soul.permanentWoundedTargetDamage,
    permanentCritDamageBonus: soul.permanentCritDamageBonus,
    permanentRenownBonusPerBane: soul.permanentRenownBonusPerBane,
    wheelturnerUnlocked: soul.wheelturnerUnlocked,
    hp: { current: max, max, temp: 0 },
  };
}

/** The Sir Brick preset — kept for the archived v1 creation flow. */
export const SIR_BRICK_PRESET: CharacterCreationInput = {
  name: 'Sir Brick',
  raceId: 'human',
  classId: 'fighter',
  baseAbilityScores: {
    str: STANDARD_ARRAY[0], // 15
    con: STANDARD_ARRAY[1], // 14
    dex: STANDARD_ARRAY[2], // 13
    wis: STANDARD_ARRAY[3], // 12
    cha: STANDARD_ARRAY[4], // 10
    int: STANDARD_ARRAY[5], // 8
  },
};
