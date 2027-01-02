import type { Character } from '../../../types/character';
import type { CombatState } from '../../../types/combat';
import { spellcastingMod } from '../../character/derived';
import { heal, healSize } from '../../character/heal';
import { getSpell } from '../../../content/spells';
import { appendLog } from '../log';
import { patchActionEconomy, patchResources } from '../types';
import {
  type CastResult,
  type CastSpellContext,
  attachSpellEffect,
  consumeSlot,
  markActionUsed,
  nextLogId,
} from './helpers';
import { t } from '../../../i18n';

/** Player-turn-start heal ticks after the immediate one. With the cast's own
 *  heal that is three knits in all (now + the start of the next two turns). */
export const REGROWTH_TICKS = 2;

/** What each of its heals can be. */
export function regrowthRange(character: Readonly<Character>): { a: number; b: number } {
  const mod = spellcastingMod(character);
  return { a: healSize(character, Math.max(1, 1 + mod)), b: healSize(character, Math.max(1, 6 + mod)) };
}

/**
 * Regrowth (2nd) — transmutation, self. The Druid's only sustain: a heal-over-
 * time the Wizard's book can't match. The cast knits 1d6 + the caster's Wisdom
 * modifier immediately, then the same amount again at the start of each of the
 * next {@link REGROWTH_TICKS} player turns (ticked in turn.ts off
 * `regrowthTurnsRemaining`). Conservative on purpose — real staying power
 * without out-healing a fight.
 */
export function castRegrowth(ctx: CastSpellContext): CastResult {
  const { state, roller } = ctx;
  let nextCharacter: Character = consumeSlot(ctx.character, 2);

  const roll = roller.roll({ count: 1, die: 6, modifier: 0 });
  const perTurn = Math.max(1, roll.total + spellcastingMod(nextCharacter));

  const before = nextCharacter.hp.current;
  nextCharacter = heal(nextCharacter, perTurn);
  const after = nextCharacter.hp.current;
  nextCharacter = patchResources(nextCharacter, {
    regrowthHealPerTurn: perTurn,
    regrowthTurnsRemaining: REGROWTH_TICKS,
  });

  let nextState: CombatState = appendLog(state, {
    id: nextLogId(state),
    kind: 'system',
    text: t('combat.log.regrowth', {
      name: nextCharacter.name,
      amount: after - before,
      perTurn,
      ticks: REGROWTH_TICKS,
    }),
  });
  nextState = attachSpellEffect(nextState, 'regrowth', 'player');

  // The Druid's Regrowth spends the main action; the Bard's Healing Word shares
  // this handler but is sung as a bonus action (castTime 'bonus'), so it spends
  // the bonus action instead — the bard heals AND still strikes the same turn.
  nextCharacter =
    getSpell(ctx.spellId).castTime === 'bonus'
      ? patchActionEconomy(nextCharacter, { bonusActionUsed: true })
      : markActionUsed(nextCharacter);
  return { state: nextState, character: nextCharacter, cast: true };
}
