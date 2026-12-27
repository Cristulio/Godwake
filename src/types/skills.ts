import type { AbilityName } from './abilities';

export type SkillName =
  | 'acrobatics'
  | 'animal-handling'
  | 'arcana'
  | 'athletics'
  | 'deception'
  | 'history'
  | 'insight'
  | 'intimidation'
  | 'investigation'
  | 'medicine'
  | 'nature'
  | 'perception'
  | 'performance'
  | 'persuasion'
  | 'religion'
  | 'sleight-of-hand'
  | 'stealth'
  | 'survival';

export const SKILL_NAMES: readonly SkillName[] = [
  'acrobatics', 'animal-handling', 'arcana', 'athletics', 'deception',
  'history', 'insight', 'intimidation', 'investigation', 'medicine',
  'nature', 'perception', 'performance', 'persuasion', 'religion',
  'sleight-of-hand', 'stealth', 'survival',
] as const;

export const SKILL_TO_ABILITY: Record<SkillName, AbilityName> = {
  'acrobatics': 'dex',
  'animal-handling': 'wis',
  'arcana': 'int',
  'athletics': 'str',
  'deception': 'cha',
  'history': 'int',
  'insight': 'wis',
  'intimidation': 'cha',
  'investigation': 'int',
  'medicine': 'wis',
  'nature': 'int',
  'perception': 'wis',
  'performance': 'cha',
  'persuasion': 'cha',
  'religion': 'int',
  'sleight-of-hand': 'dex',
  'stealth': 'dex',
  'survival': 'wis',
};

export type ProficiencyLevel = 'none' | 'proficient' | 'expert';

/**
 * Per the no-flavor-only rule: a skill is "enabled" only if it has an engine
 * consumer. Skills were removed from the player flow (no creation or level-up
 * picker), so the enabled set now exists purely to keep the event ↔ skill-check
 * contract honest: every enabled skill is read by at least one event, and every
 * event skill-check names an enabled skill (both asserted in `content/events`).
 * The four still-disabled skills (acrobatics, animal-handling, nature,
 * performance) have no natural event home and would be contrived to wire, so
 * they stay disabled. Disabled skills remain in the type union so existing save
 * data and any future engine hook keep resolving; consumers filter by this map.
 */
export const SKILL_ENABLED: Record<SkillName, boolean> = {
  acrobatics: false,
  'animal-handling': false,
  arcana: true,
  athletics: true,
  deception: true,
  history: true,
  insight: true,
  intimidation: true,
  investigation: true,
  medicine: true,
  nature: false,
  perception: true,
  performance: false,
  persuasion: true,
  religion: true,
  'sleight-of-hand': true,
  stealth: true,
  survival: true,
};

export function isSkillEnabled(s: SkillName): boolean {
  return SKILL_ENABLED[s] === true;
}
