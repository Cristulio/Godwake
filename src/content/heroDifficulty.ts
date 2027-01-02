import type { ClassId } from '../schemas/ids';

/** Out of 100 runs with no upgrades, how many beat the boss of chapter 1 with Auto playing. Measured by scripts/sim-hero-difficulty.ts: run it again when the fights change. */
export const FIRST_CHAPTER_WINS: Partial<Record<ClassId, number>> = {
  rogue: 41,
  wizard: 45,
  druid: 45,
  fighter: 46,
  ranger: 61,
  paladin: 62,
  bard: 65,
  monk: 69,
  barbarian: 78,
};

export type Difficulty = 'easy' | 'normal' | 'hard';

export function heroDifficulty(id: ClassId): Difficulty {
  const wins = FIRST_CHAPTER_WINS[id] ?? 0;
  return wins >= 65 ? 'easy' : wins >= 45 ? 'normal' : 'hard';
}
