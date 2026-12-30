import { t } from '../../../i18n';
import type { Character } from '../../../types/character';
import type { CombatState } from '../../../types/combat';
import { isRaging } from '../../character/derived';
import { hasPower } from '../../items/worn';
import { combatResult, patchDelveBudgets, patchHp, type CombatActionResult } from '../types';
import { heroesTurn, isSpent, nameOf, recall, remember, spend, tell, worked } from './memory';

/** Slow Debt: a third now, a third at the start of the next turn and the last one a turn later. */
export function payLater(state: CombatState, character: Readonly<Character>, amount: number): { state: CombatState; now: number } {
  const third = Math.floor(amount / 3);
  if (third === 0 || !hasPower(character, 'slow-debt')) return { state, now: amount };
  const [next, last] = recall(state).debt ?? [0, 0];
  const now = amount - 2 * third;
  const owed = remember(worked(state, 'slow-debt'), { debt: [next + third, last + third] });
  return { state: tell(owed, t('combat.log.damageSplit', { item: nameOf('slow-debt'), now, later: third })), now };
}

/** Band of Renewal keeps count of the HP that damage takes. What the hero pays with is not damage. */
export function countLost(state: CombatState, character: Readonly<Character>, amount: number): CombatState {
  const lost = Math.min(character.hp.current, Math.max(0, amount - character.hp.temp));
  return lost > 0 && hasPower(character, 'band-of-renewal') ? remember(state, { lost: (recall(state).lost ?? 0) + lost }) : state;
}

/** For the powers that ask how much a blow did, and whether there was one. */
export function rememberHurt(state: CombatState, character: Readonly<Character>, amount: number): CombatState {
  if (amount <= 0) return state;
  let next = state;
  if (hasPower(character, 'scar-coat')) next = remember(next, { scars: (recall(next).scars ?? 0) + amount });
  return hasPower(character, 'long-goodbye') && !heroesTurn(next) ? remember(next, { hurt: true }) : next;
}

/** Bloodrage Wrath: the blow that would kill leaves 1 HP, and so does any other until the hero's next turn ends. */
export function refuseDeath(state: CombatState, character: Character): CombatActionResult | null {
  const stillStanding = (recall(state).deathless ?? 0) > 0;
  if (!stillStanding && (!isRaging(character) || !hasPower(character, 'bloodrage-wrath-3') || isSpent(state, 'bloodrage-wrath-3'))) return null;
  const next = stillStanding ? state : spend(remember(worked(state, 'bloodrage-wrath-3'), { deathless: heroesTurn(state) ? 2 : 1 }), 'bloodrage-wrath-3');
  return combatResult(tell(next, t('combat.log.cannotDie', { item: nameOf('bloodrage-wrath-3'), name: character.name })), character);
}

/** Ring of the Restless Lich: death, once a run, is a way back with half the HP. */
export function comeBack(state: CombatState, character: Character): CombatActionResult | null {
  if (character.delveBudgets?.cameBack || !hasPower(character, 'ring-of-the-restless-lich')) return null;
  const current = Math.max(1, Math.round(character.hp.max / 2));
  return combatResult(
    tell(worked(state, 'ring-of-the-restless-lich'), t('combat.log.comesBack', { item: nameOf('ring-of-the-restless-lich'), name: character.name, n: current })),
    patchDelveBudgets(patchHp(character, { current, temp: 0 }), { cameBack: true }),
  );
}

/** The fight is won: Band of Renewal gives back half of what it took. */
export function afterFight(state: CombatState, character: Character): CombatActionResult {
  const healed = Math.min(character.hp.max - character.hp.current, Math.round((recall(state).lost ?? 0) / 2));
  if (healed <= 0 || !hasPower(character, 'band-of-renewal')) return combatResult(state, character);
  return combatResult(
    tell(worked(state, 'band-of-renewal'), t('combat.log.powerHeals', { item: nameOf('band-of-renewal'), n: healed })),
    patchHp(character, { current: character.hp.current + healed }),
  );
}
