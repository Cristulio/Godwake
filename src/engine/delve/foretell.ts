import type { EventChoice } from '../../schemas/event';
import type { Character } from '../../types/character';
import { createDiceRoller, fixedRoller } from '../dice';
import { applyEventOutcome, rollChoiceCheck, type AppliedEffect } from './applyEventOutcome';

export interface Foretold {
  /** How often `gains` is what happens. Undefined when it always does. */
  chance?: number;
  gains: AppliedEffect[];
  /** What happens the rest of the time. */
  losses: AppliedEffect[];
}

/** How often this hero pulls a choice off: every face of its die, thrown at the check the game makes. */
export function choiceOdds(choice: EventChoice, character: Character): number {
  if (!choice.skillCheck && choice.successChance === undefined) return 1;
  const faces = choice.skillCheck ? 20 : 100;
  const good = Array.from({ length: faces }, (_, i) => rollChoiceCheck(choice, fixedRoller(() => i + 1), character)).filter((r) => r.succeeded);
  return good.length / faces;
}

/** What a choice will do, told before it's made. It plays the outcome on a copy of the hero, so the numbers are the ones that land. */
export function foretellChoice(character: Character, choice: EventChoice, goldScale = 1, hpScale = 1, depth = 1): Foretold {
  const gamble = choice.skillCheck !== undefined || choice.successChance !== undefined;
  const play = (face: number) =>
    applyEventOutcome(character, rollChoiceCheck(choice, fixedRoller(() => face), character).outcome, createDiceRoller('foretell'), goldScale, hpScale, depth).promises;
  if (!gamble) return { gains: play(1), losses: [] };
  return { chance: choiceOdds(choice, character), gains: play(choice.skillCheck ? 20 : 1), losses: play(choice.skillCheck ? 1 : 100) };
}
