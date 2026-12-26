import type { Character } from '../../types/character';
import type { DiceRoller } from '../dice';
import type {
  EventChoice,
  EventChoiceOutcome,
  EventEffect,
  EventOutcome,
} from '../../schemas/event';
import type { ItemRef } from '../../schemas/item';
import type { QuirkModifiers } from '../../schemas/quirk';
import { getBlessing } from '../../content/blessings';
import { blessingsForCharacter, rollBlessingOptions } from '../character/blessings';
import { combatLean } from '../character/combatLean';
import { listQuirks, getQuirk } from '../../content/quirks';
import { modifierFor } from '../character/derived';
import { t, getLocalized } from '../../i18n';
import { localizedItemName } from '../../components/inventory/itemDisplay';
import { skillCheck, type SkillCheckResult } from '../character/skillCheck';
import { bossIntelBuffFor, type BossIntelBuff } from '../../content/bossIntel';
import { rollItem } from '../items/rollItem';
import { scaleGold } from './eventGoldScale';

/** Plain-text record of a single effect that landed. Useful for UI summaries. */
export interface AppliedEffect {
  kind: EventEffect['kind'];
  /** Localized one-line summary, stat first. A loss starts with "-". */
  detail: string;
}

export interface EventOutcomeResult {
  /** Fresh character reference; immutable-style for memo'd consumers. */
  character: Character;
  /** What landed, in order. UI surfaces these as a tidy list. */
  effectsApplied: AppliedEffect[];
  /**
   * If set, DelveScreen must spawn a combat with these monsters instead of
   * advancing the room. Created by `spawn_ambush` effects.
   */
  ambush?: { monsterDefIds: string[] };
}

/**
 * Availability of a choice for the current character. `ok=true` means every
 * gate passes; `ok=false` means at least one gate fails and the UI should
 * disable / hide the option. The first failing gate populates `reason`.
 */
export type ChoiceAvailability =
  | { ok: true }
  | { ok: false; reason: string; gate: 'gold' | 'hp' };

/** HP this choice always takes. A gamble has no price, only a risk. */
export function choiceHpPrice(choice: EventChoice, hpScale = 1): number {
  if (choice.skillCheck || choice.successChance !== undefined || 'random' in choice.outcome) return 0;
  return choice.outcome.effects.reduce(
    (sum, e) => (e.kind === 'hp_delta' && e.amount < 0 ? sum - scaleGold(e.amount, hpScale) : sum),
    0,
  );
}

/**
 * Check whether the character can pay for a choice: its gold cost, then its sure
 * HP price. Returns the first failing gate's reason so the UI can show a single,
 * specific blocker.
 *
 * Event wounds floor at 1 HP, so without the HP gate a soul on its last legs
 * would get every blood price for free.
 *
 * `goldScale` and `hpScale` match the ones `applyEventOutcome` charges with, so
 * the gate asks for exactly what the outcome will take.
 */
export function canTakeChoice(
  character: Character,
  choice: EventChoice,
  goldScale = 1,
  hpScale = 1,
): ChoiceAvailability {
  if (choice.requiresGold !== undefined) {
    const cost = scaleGold(choice.requiresGold, goldScale);
    if (character.goldInPocket < cost) {
      return {
        ok: false,
        gate: 'gold',
        reason: t('delve.outcome.needGold', { cost, have: character.goldInPocket }),
      };
    }
  }
  const blood = choiceHpPrice(choice, hpScale);
  if (blood > 0 && character.hp.current <= blood) {
    return {
      ok: false,
      gate: 'hp',
      reason: t('delve.outcome.needHp', { cost: blood, have: character.hp.current }),
    };
  }
  return { ok: true };
}

export interface ChoiceCheckResult {
  /** Undefined when the choice was deterministic (no roll happened). */
  succeeded?: boolean;
  outcome: EventChoiceOutcome;
  /** Present when a `skillCheck` choice was rolled — for UI to show the tally. */
  skillCheck?: SkillCheckResult;
}

/**
 * Resolve a choice's gamble, when it has one. Three modes, in priority order:
 *
 *  1. `skillCheck` — a real d20 + ability + proficiency roll vs a DC (needs the
 *     character). Pass → `outcome`, fail → `failureOutcome`.
 *  2. `successChance` — a flat 1d100 lottery that ignores the character sheet.
 *  3. neither — deterministic; `outcome` is returned unchanged.
 *
 * Failure falls through to `failureOutcome`, or a quiet empty outcome if none
 * was supplied.
 */
export function rollChoiceCheck(
  choice: EventChoice,
  roller: DiceRoller,
  character?: Character,
): ChoiceCheckResult {
  const emptyFallback: EventChoiceOutcome = { resolution: t('delve.outcome.miss'), effects: [] };

  if (choice.skillCheck && character) {
    const result = skillCheck(character, choice.skillCheck.skill, choice.skillCheck.dc, roller);
    if (result.passed) {
      return { succeeded: true, outcome: choice.outcome, skillCheck: result };
    }
    return { succeeded: false, outcome: choice.failureOutcome ?? emptyFallback, skillCheck: result };
  }

  if (choice.successChance === undefined) return { outcome: choice.outcome };
  const roll = roller.roll('1d100').total;
  const threshold = Math.round(choice.successChance * 100);
  const succeeded = roll <= threshold;
  if (succeeded) return { succeeded: true, outcome: choice.outcome };
  return { succeeded: false, outcome: choice.failureOutcome ?? emptyFallback };
}

/**
 * Resolve a choice outcome — single or weighted-random — into a concrete
 * outcome via the roller. Random branches are picked by rolling 1-100 and
 * walking the cumulative-weight ladder.
 */
export function resolveChoiceOutcome(
  outcome: EventChoiceOutcome,
  roller: DiceRoller,
): EventOutcome {
  if ('resolution' in outcome) return outcome;
  const entries = outcome.random;
  const total = entries.reduce((sum, e) => sum + e.weight, 0);
  const roll = roller.roll('1d100').total;
  // Map d100 (1-100) into [0, total).
  const pick = ((roll - 1) % total) + 0.5;
  let cursor = 0;
  for (const e of entries) {
    cursor += e.weight;
    if (pick <= cursor) return e.outcome;
  }
  return entries[entries.length - 1].outcome;
}

/** What a quirk reroll pays a character with no bane to trade. Scales with the chapter like all event gold. */
const NO_BANE_GOLD = 5;

/** Read once, when a run starts: a quirk gained halfway through would never use them. */
const START_ONLY_MODIFIERS: (keyof QuirkModifiers)[] = ['startBonusGold', 'rerollMissesPerDelve'];

function firstBaneIndex(character: Character): number {
  return character.quirks.findIndex((id) => {
    try {
      return getQuirk(id).sentiment === 'bane';
    } catch {
      return false;
    }
  });
}

/** Swap the quirk at `index` for a random one that works from this room on, or null if none is left. */
function rerollQuirk(
  character: Character,
  index: number,
  roller: DiceRoller,
): { character: Character; oldId: string; newId: string } | null {
  const pool = listQuirks().filter(
    (q) =>
      !character.quirks.includes(q.id) &&
      !START_ONLY_MODIFIERS.some((key) => q.modifiers[key] !== undefined),
  );
  if (pool.length === 0) return null;
  const newId = pool[roller.roll('1d100').total % pool.length].id;
  const quirks = [...character.quirks];
  const oldId = quirks[index];
  quirks[index] = newId;
  return { character: { ...character, quirks }, oldId, newId };
}

function blessingName(id: string): string {
  return getLocalized('blessings', id, 'name', getBlessing(id).name);
}

function quirkName(id: string): string {
  return getLocalized('quirks', id, 'name', getQuirk(id).name);
}

function signed(n: number): string {
  return n > 0 ? `+${n}` : `${n}`;
}

function bossBuffDetail(buff: BossIntelBuff): string {
  if (buff.tier === 'battle-plan') return t('delve.outcome.bossPlan', { n: buff.tempHp });
  return buff.bracedSave ? t('delve.outcome.bossSave') : t('delve.outcome.bossStrike');
}

/**
 * Apply a resolved outcome to a character. Returns a fresh character
 * reference, a list of effect summaries, and an optional ambush sentinel for
 * the caller to honor (spawn combat instead of advancing the room).
 *
 * HP costs floor at 1 (a non-combat event never kills). Healing past full HP
 * turns into temporary HP, so a healthy soul still gets something for it.
 * Gold floors at 0: a choice that costs more than the player has should have
 * been gated upstream; this is a safety net.
 *
 * `goldScale` multiplies every gold reward AND cost in the outcome (`gold_delta`
 * both signs, `cha_scaled_gold`) by the same chapter factor, so a flat authored
 * payout stays proportional to the chapter economy and a "pay X for Y" trade
 * scales as a unit. 1 = unscaled (Ch1 baseline / boss-intel, whose fees already
 * scale). See `eventGoldScale`.
 *
 * `hpScale` does the same for `hp_delta` and `temp_hp`: a flat heal/cost grows
 * with the chapter's HP pool (the hotter `eventHpScale` ramp) so it stays a
 * constant slice of the bar instead of going stale deep. `depth` is the chapter
 * a rolled item drops at. The other effects (blessings, run buffs, quirk
 * rerolls) are depth-agnostic and stay flat.
 */
export function applyEventOutcome(
  character: Character,
  outcome: EventOutcome,
  roller: DiceRoller,
  goldScale = 1,
  hpScale = 1,
  depth = 1,
): EventOutcomeResult {
  let next: Character = { ...character };
  const effectsApplied: AppliedEffect[] = [];
  let ambush: EventOutcomeResult['ambush'];
  const report = (kind: EventEffect['kind'], detail: string) => effectsApplied.push({ kind, detail });

  for (const effect of outcome.effects) {
    switch (effect.kind) {
      case 'hp_delta': {
        const amount = scaleGold(effect.amount, hpScale);
        const { current, max, temp } = next.hp;
        if (amount < 0) {
          const after = Math.max(1, current + amount);
          next = { ...next, hp: { ...next.hp, current: after } };
          report(
            effect.kind,
            after < current ? t('delve.outcome.hp', { n: signed(after - current) }) : t('delve.outcome.hpFloor'),
          );
          break;
        }
        const healed = Math.min(max - current, amount);
        const spare = amount - healed;
        next = { ...next, hp: { ...next.hp, current: current + healed, temp: Math.max(temp, spare) } };
        if (healed > 0) report(effect.kind, t('delve.outcome.hp', { n: signed(healed) }));
        if (spare > temp) report('temp_hp', t('delve.outcome.tempHp', { n: spare }));
        else if (healed === 0) report(effect.kind, t('delve.outcome.hpFull'));
        break;
      }
      case 'temp_hp': {
        const granted = scaleGold(effect.amount, hpScale);
        // Temp HP doesn't stack: the higher of current and granted stays.
        const held = next.hp.temp;
        next = { ...next, hp: { ...next.hp, temp: Math.max(held, granted) } };
        report(
          effect.kind,
          granted > held
            ? t('delve.outcome.tempHp', { n: granted })
            : t('delve.outcome.tempHpKept', { n: held }),
        );
        break;
      }
      case 'gold_delta': {
        const before = next.goldInPocket;
        const after = Math.max(0, before + scaleGold(effect.amount, goldScale));
        next = { ...next, goldInPocket: after };
        report(effect.kind, t('delve.outcome.gold', { n: signed(after - before) }));
        break;
      }
      case 'cha_scaled_gold': {
        const bonus = scaleGold(Math.max(0, modifierFor(next, 'cha')) * effect.perPoint, goldScale);
        if (bonus > 0) {
          next = { ...next, goldInPocket: next.goldInPocket + bonus };
          report(effect.kind, t('delve.outcome.goldCharisma', { n: bonus }));
        }
        break;
      }
      case 'grant_item': {
        const ref: ItemRef =
          typeof effect.item === 'string'
            ? { itemId: effect.item }
            : rollItem(roller, { ...effect.item, classId: next.classId, depth });
        next = { ...next, inventory: [...next.inventory, ref] };
        report(effect.kind, t('delve.outcome.item', { name: localizedItemName(ref) }));
        break;
      }
      case 'grant_blessing':
      case 'grant_blessing_id': {
        const held = next.blessings;
        const usable = blessingsForCharacter(next);
        const named =
          effect.kind === 'grant_blessing_id'
            ? effect.ids.find((id) => !held.includes(id) && usable.some((b) => b.id === id))
            : undefined;
        const id = named ?? rollBlessingOptions(roller, 1, next, held)[0];
        if (id) {
          next = { ...next, blessings: [...held, id] };
          report(effect.kind, t('delve.outcome.blessing', { name: blessingName(id) }));
        } else {
          report(effect.kind, t('delve.outcome.noBlessing'));
        }
        break;
      }
      case 'grant_quirk_reroll': {
        const baneIndex = firstBaneIndex(next);
        if (baneIndex === -1) {
          const gold = scaleGold(NO_BANE_GOLD, goldScale);
          next = { ...next, goldInPocket: next.goldInPocket + gold };
          report('gold_delta', t('delve.outcome.noBane', { n: gold }));
          break;
        }
        const traded = rerollQuirk(next, baneIndex, roller);
        if (traded) {
          next = traded.character;
          report(
            effect.kind,
            t('delve.outcome.quirk', { old: quirkName(traded.oldId), new: quirkName(traded.newId) }),
          );
        } else {
          report(effect.kind, t('delve.outcome.noQuirk'));
        }
        break;
      }
      case 'apply_attack_bonus_run': {
        // Lean-aware (combatLean — class + subclass): lean-casters get the
        // spell-attack side, lean-martials the weapon side. Same split as
        // the camp-boon table and the boss-intel weak spot. Supersedes the
        // old full-caster class rule: a Valor bard or Moon druid keeps the
        // weapon bonus now; a Radiant paladin gets the spell one.
        const isCaster = combatLean(next) === 'caster';
        next = isCaster
          ? {
              ...next,
              delveSpellAttackBonus: (next.delveSpellAttackBonus ?? 0) + effect.amount,
            }
          : {
              ...next,
              delveAttackBonus: (next.delveAttackBonus ?? 0) + effect.amount,
            };
        report(
          effect.kind,
          isCaster
            ? t('delve.event.eff.spellAttackRun', { n: effect.amount })
            : t('delve.event.eff.attackRun', { n: effect.amount }),
        );
        break;
      }
      case 'spawn_ambush': {
        ambush = { monsterDefIds: effect.monsterDefIds };
        report(effect.kind, t('delve.outcome.ambush', { count: effect.monsterDefIds.length }));
        break;
      }
      case 'grant_boss_buff': {
        const existing = next.bossIntel ?? {};
        // Battle Plan supersedes Weak Spot; never downgrade if both fire.
        const current = existing[effect.bossDefId];
        const upgraded =
          current === 'battle-plan' || effect.tier === 'battle-plan'
            ? 'battle-plan'
            : 'weak-spot';
        next = {
          ...next,
          bossIntel: { ...existing, [effect.bossDefId]: upgraded },
        };
        // Pass the class so the grant-time copy matches the edge the soul will
        // actually get (casters read the braced-save weak spot, not the strike).
        const buff = bossIntelBuffFor(effect.bossDefId, effect.tier, next);
        if (buff) report(effect.kind, bossBuffDetail(buff));
        break;
      }
      case 'mark_bold_approach': {
        const existing = next.boldApproachBosses ?? [];
        if (!existing.includes(effect.bossDefId)) {
          next = {
            ...next,
            boldApproachBosses: [...existing, effect.bossDefId],
          };
        }
        report(effect.kind, t('delve.outcome.bossGold'));
        break;
      }
    }
  }

  return { character: next, effectsApplied, ambush };
}
