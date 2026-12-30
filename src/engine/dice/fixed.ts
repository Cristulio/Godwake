import type { DiceExpression, RollResult } from '../../types/dice';
import { parseDiceExpression, type DiceRoller } from './dice';

/** Dice that always land on what `face` says for a die of that size: for asking a rule what it can do without throwing anything. */
export function fixedRoller(face: (die: number) => number): DiceRoller {
  const land = (expression: DiceExpression): RollResult => {
    const rolls = Array.from({ length: expression.count }, () => face(expression.die));
    const d20 = expression.die === 20 && expression.count === 1;
    return {
      expression,
      rolls,
      modifier: expression.modifier,
      total: rolls.reduce((a, b) => a + b, 0) + expression.modifier,
      natural20: d20 && rolls[0] === 20,
      natural1: d20 && rolls[0] === 1,
      advantage: 'normal',
    };
  };
  return {
    roll: (expression) => land(typeof expression === 'string' ? parseDiceExpression(expression) : expression),
    d20: (_, modifier = 0) => land({ count: 1, die: 20, modifier }),
    serialize: () => ({ state: 0 }),
  };
}
