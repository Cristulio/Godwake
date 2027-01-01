import type { ClassId } from '../schemas/ids';

/** Out of 100 runs with no upgrades, how many beat the boss of chapter 1 with Auto playing. Measured by scripts/sim-hero-difficulty.ts: run it again when the fights change. */
export const FIRST_CHAPTER_WINS: Partial<Record<ClassId, number>> = {
  fighter: 40,
  rogue: 40,
  druid: 47,
  wizard: 47,
  paladin: 55,
  ranger: 57,
  bard: 62,
  monk: 63,
  barbarian: 77,
};

export type Difficulty = 'easy' | 'normal' | 'hard';

export function heroDifficulty(id: ClassId): Difficulty {
  const wins = FIRST_CHAPTER_WINS[id] ?? 0;
  return wins >= 60 ? 'easy' : wins >= 45 ? 'normal' : 'hard';
}
