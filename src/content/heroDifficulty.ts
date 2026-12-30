import type { ClassId } from '../schemas/ids';

/** Out of 100 runs with no upgrades, how many beat the boss of chapter 1 with Auto playing. Measured by scripts/sim-hero-difficulty.ts: run it again when the fights change. */
export const FIRST_CHAPTER_WINS: Partial<Record<ClassId, number>> = {
  fighter: 39,
  rogue: 41,
  druid: 50,
  wizard: 54,
  paladin: 58,
  ranger: 60,
  barbarian: 72,
  monk: 72,
  bard: 74,
};

export type Difficulty = 'easy' | 'normal' | 'hard';

export function heroDifficulty(id: ClassId): Difficulty {
  const wins = FIRST_CHAPTER_WINS[id] ?? 0;
  return wins >= 65 ? 'easy' : wins >= 45 ? 'normal' : 'hard';
}
