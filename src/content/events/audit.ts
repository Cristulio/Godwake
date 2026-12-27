import type {
  EventTemplate,
  EventChoice,
  EventEffect,
  EventOutcome,
} from '../../schemas/event';
import type { Character } from '../../types/character';
import { skillBonus } from '../../engine/character/skillCheck';

/**
 * The events-overhaul gate (events-overhaul-spec). An event should read like a
 * Slay-the-Spire "?" room: a real decision with consequences.
 *
 * The hard, automatable bar is the **risk-free gamble**: a gated option (skill
 * check or chance) whose FAILURE carries no cost — you risk nothing to try for
 * the reward (the Scribe's "sell a lie" +25/whiff archetype). Every gated option
 * must have a real failure cost. This is the systemic pattern and the one a test
 * can enforce cleanly going forward.
 *
 * (Consequence-free LOOT/THEFT grabs — a deterministic "take the gold from the
 * shrine" with no karma — are the other free-upside shape, but they can't be
 * auto-distinguished from legitimate virtuous-decline beats like "walk out of
 * the greed vault empty-handed," so those are curated by hand, not gated here.)
 */

/** Effects that represent a cost or a risk the player pays. */
function isCostEffect(e: EventEffect): boolean {
  if (e.kind === 'hp_delta' || e.kind === 'gold_delta') return e.amount < 0;
  if (e.kind === 'bond') return e.as === 'foe';
  if (e.kind === 'shop_prices') return e.percent > 0;
  return e.kind === 'spawn_ambush';
}

/** Effects that represent a reward the player gains. */
function isRewardEffect(e: EventEffect): boolean {
  switch (e.kind) {
    case 'hp_delta':
    case 'gold_delta':
      return e.amount > 0;
    case 'bond':
      return e.as === 'friend';
    case 'shop_prices':
      return e.percent < 0;
    case 'temp_hp':
    case 'cha_scaled_gold':
    case 'grant_blessing':
    case 'grant_blessing_id':
    case 'grant_item':
    case 'grant_quirk_reroll':
    case 'apply_attack_bonus_run':
    case 'grant_boss_buff':
      return true;
    default:
      return false; // mark_bold_approach etc. — tactical/neutral, not a reward
  }
}

/** A reward with no cost/risk in the same bundle. */
function isPositiveOnly(effects: EventEffect[]): boolean {
  return effects.some(isRewardEffect) && !effects.some(isCostEffect);
}

/** A gated option (skill check / chance) whose failure costs nothing — a
 *  risk-free gamble at the reward. This is the test gate. */
export function isRiskFreeGamble(choice: EventChoice): boolean {
  const gated = choice.skillCheck != null || choice.successChance != null;
  if (!gated) return false;
  // An absent failureOutcome means "nothing happens on failure" — the no-risk case.
  const fail = choice.failureOutcome ? choice.failureOutcome.effects : [];
  if (fail.length === 0) return true;
  return !fail.some(isCostEffect);
}

/** Risk-free gambles in an event (empty = clean). The hard gate. */
export function riskFreeGambles(ev: EventTemplate): EventChoice[] {
  return ev.choices.filter(isRiskFreeGamble);
}

/** A deterministic option that's a reward with no cost — reporting only (the
 *  hand-curated loot/theft-vs-decline judgment, not an automatable gate). */
export function isPositiveOnlyDeterministic(choice: EventChoice): boolean {
  const gated = choice.skillCheck != null || choice.successChance != null;
  return !gated && isPositiveOnly(choice.outcome.effects);
}

/** Some way this option can go leaves the character exactly as it was. */
export function canDoNothing(choice: EventChoice): boolean {
  const outcomes = [choice.outcome, ...(choice.failureOutcome ? [choice.failureOutcome] : [])];
  return outcomes.some((o) => o.effects.length === 0);
}

/** Most gold this option can take, on any branch. */
export function goldAtRisk(choice: EventChoice): number {
  const lost = (o: EventOutcome) =>
    o.effects.reduce((sum, e) => (e.kind === 'gold_delta' && e.amount < 0 ? sum - e.amount : sum), 0);
  return Math.max(lost(choice.outcome), choice.failureOutcome ? lost(choice.failureOutcome) : 0);
}

/**
 * What an option is worth on average, one number per currency. Currencies are
 * never traded against each other: whether 6 HP is a good price for a blessing
 * is the player's call, not the audit's.
 */
type Worth = Record<'hp' | 'tempHp' | 'gold' | 'blessing' | 'item' | 'quirk' | 'attack' | 'peace' | 'favour' | 'prices', number>;

function worthOf(effects: EventEffect[], weight: number, into: Worth): void {
  for (const e of effects) {
    switch (e.kind) {
      case 'hp_delta':
        into.hp += e.amount * weight;
        break;
      case 'temp_hp':
        into.tempHp += e.amount * weight;
        break;
      case 'gold_delta':
        into.gold += e.amount * weight;
        break;
      case 'grant_blessing':
      case 'grant_blessing_id':
        into.blessing += weight;
        break;
      case 'grant_item':
        into.item += weight;
        break;
      case 'grant_quirk_reroll':
        into.quirk += weight;
        break;
      case 'apply_attack_bonus_run':
        into.attack += e.amount * weight;
        break;
      case 'spawn_ambush':
        into.peace -= e.monsterDefIds.length * weight;
        break;
      case 'bond':
        if (e.as === 'friend') into.favour += weight;
        else into.peace -= weight;
        break;
      case 'shop_prices':
        into.prices -= e.percent * weight;
        break;
    }
  }
}

function expectedWorth(choice: EventChoice, character: Character): Worth {
  const worth: Worth = { hp: 0, tempHp: 0, gold: 0, blessing: 0, item: 0, quirk: 0, attack: 0, peace: 0, favour: 0, prices: 0 };
  const chance = successOdds(choice, character);
  worthOf(choice.outcome.effects, chance, worth);
  if (choice.failureOutcome) worthOf(choice.failureOutcome.effects, 1 - chance, worth);
  return worth;
}

/** Odds this character pulls the option off. A natural 1 always fails and a natural 20 always works. */
export function successOdds(choice: EventChoice, character: Character): number {
  if (!choice.skillCheck) return choice.successChance ?? 1;
  const { skill, dc } = choice.skillCheck;
  return Math.min(19, Math.max(1, 21 - dc + skillBonus(character, skill))) / 20;
}

/**
 * Options that every one of `characters` should skip: some other option of the
 * event is at least as good in every currency and better in one.
 */
export function dominatedChoices(ev: EventTemplate, characters: Character[]): EventChoice[] {
  return ev.choices.filter((choice) =>
    characters.every((c) => {
      const mine = Object.entries(expectedWorth(choice, c)) as [keyof Worth, number][];
      return ev.choices.some((other) => {
        if (other === choice) return false;
        const theirs = expectedWorth(other, c);
        return mine.every(([k, v]) => theirs[k] >= v) && mine.some(([k, v]) => theirs[k] > v);
      });
    }),
  );
}
