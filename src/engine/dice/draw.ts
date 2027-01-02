import type { DiceRoller } from './dice';

/** One of the list, each as likely as the next (lists of up to some hundreds). */
export function draw<T>(roller: DiceRoller, list: readonly T[]): T {
  const upTo9999 = (roller.roll('1d100').total - 1) * 100 + roller.roll('1d100').total - 1;
  return list[upTo9999 % list.length];
}
