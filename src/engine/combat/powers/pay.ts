import { getSpell } from '../../../content/spells';
import { t } from '../../../i18n';
import type { Character, SpellSlotLevel } from '../../../types/character';
import type { CombatState } from '../../../types/combat';
import { hasPower, type Power } from '../../items/worn';
import { combatResult, patchHp, patchResources, patchSpellSlots, type CombatActionResult } from '../types';
import { isSpent, nameOf, recall, recallTurn, remember, rememberTurn, spend, tell, worked } from './memory';

const PURSES = {
  /** Resolve, Fury or Focus. */
  martial: 'martialPointsRemaining',
  ki: 'kiPointsRemaining',
  inspiration: 'inspirationDiceRemaining',
  cunning: 'cunningActionUsesRemaining',
} as const;

/** What a move takes. A spell takes one slot, whose level is the purse. */
export interface Price {
  /** The move's id, or the spell's. */
  move: string;
  purse: keyof typeof PURSES | SpellSlotLevel;
  cost: number;
}

const isSlot = (purse: Price['purse']): purse is SpellSlotLevel => typeof purse === 'number';

const left = (character: Readonly<Character>, purse: Price['purse']): number =>
  (isSlot(purse) ? character.resources.spellSlots?.[purse] : character.resources[PURSES[purse]]) ?? 0;

/** The power that makes this move free, if one does. Without the fight at hand nobody can tell. */
function freeBy(state: CombatState | undefined, character: Readonly<Character>, { move }: Price): Power | undefined {
  if (!state) return undefined;
  if (recall(state).freeMove === move && hasPower(character, 'fools-motley')) return 'fools-motley';
  return hasPower(character, 'sages-diadem') && !isSpent(state, 'sages-diadem') ? 'sages-diadem' : undefined;
}

/** Red Ledger: HP for each point that is missing, or for each level of a slot that isn't there. */
function bloodPrice(character: Readonly<Character>, { purse, cost }: Price): number {
  const missing = isSlot(purse) ? purse : cost - left(character, purse);
  return Math.max(1, Math.round((character.hp.max * missing) / 10));
}

/** Whether the points or the slot are there and nothing makes the move free. */
export const takesPurse = (state: CombatState, character: Readonly<Character>, price: Price): boolean =>
  left(character, price.purse) >= price.cost && !freeBy(state, character, price);

export function canPay(state: CombatState | undefined, character: Readonly<Character>, price: Price): boolean {
  if (left(character, price.purse) >= price.cost || freeBy(state, character, price)) return true;
  return hasPower(character, 'red-ledger') && character.hp.current > bloodPrice(character, price);
}

/** What a power does to the price of a move right now: nothing to pay, or HP in place of what is missing. Null when it is the usual price. */
export function priceNow(state: CombatState, character: Readonly<Character>, price: Price): 'free' | { hp: number } | null {
  if (freeBy(state, character, price)) return 'free';
  return left(character, price.purse) < price.cost && hasPower(character, 'red-ledger') ? { hp: bloodPrice(character, price) } : null;
}

/** What the saved-up turns of the Ember Jar can go into. A move that does no damage leaves them in the jar. */
const BURNS = ['flurry-of-blows', 'stunning-strike', 'elemental-burst'];
function takesEmbers({ move, purse }: Price): boolean {
  return isSlot(purse) ? getSpell(move).damageType !== undefined : BURNS.includes(move);
}

export interface Paid extends CombatActionResult {
  /** Points or slots that really left the purse. */
  spent: number;
  /** Turns saved in the Ember Jar that this move takes along. */
  embers: number;
}

/** Pays for a move that `canPay` said yes to. */
export function pay(state: CombatState, character: Character, price: Price): Paid {
  const { move, purse, cost } = price;
  const free = freeBy(state, character, price);
  if (free) {
    const told = tell(worked(state, free), t('combat.log.costsNothing', { item: nameOf(free) }));
    return { state: free === 'sages-diadem' ? spend(told, free) : told, character, spent: 0, embers: 0 };
  }

  const have = left(character, purse), spent = Math.min(have, cost);
  let next = state;
  let payer = isSlot(purse) ? patchSpellSlots(character, { [purse]: have - spent }) : patchResources(character, { [PURSES[purse]]: have - spent });
  if (spent < cost) {
    const blood = bloodPrice(character, price);
    payer = patchHp(payer, { current: payer.hp.current - blood });
    next = tell(worked(next, 'red-ledger'), t('combat.log.paysWithHp', { item: nameOf('red-ledger'), name: character.name, n: blood }));
  }
  if (purse === 'ki' && hasPower(character, 'borrowed-breath')) next = rememberTurn(next, { kiSpent: (recallTurn(next).kiSpent ?? 0) + spent });

  let embers = 0;
  if (hasPower(character, 'ember-jar') && spent > 0 && purse !== 'martial' && purse !== 'cunning') {
    next = rememberTurn(next, { spentOne: true });
    if (takesEmbers(price)) {
      embers = recall(next).embers ?? 0;
      const waits = move === 'flurry-of-blows' || move === 'stunning-strike';
      if (embers > 0) next = remember(next, { embers: 0, ...(waits ? { emberMove: { move, embers } } : {}) });
    }
  }
  return { ...combatResult(next, payer), spent, embers };
}
