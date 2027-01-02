import { t } from '../../../i18n';
import type { Character } from '../../../types/character';
import type { CombatState } from '../../../types/combat';
import { isRaging } from '../../character/derived';
import { fitMaxHp } from '../../character/maxHp';
import { heal, healOf } from '../../character/heal';
import { bestSpentSlot } from '../../character/purse';
import { hasPower, type Power } from '../../items/worn';
import { combatResult, patchDelveBudgets, patchHp, patchSpellSlots, type CombatActionResult } from '../types';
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

const EMBER_SHARE = 0.1, COMMUNION = 2;
/** Hecate's Reserve gives back the best slot that was used, up to this level. */
const RESERVE_LEVEL = 3;

/** The fight is won, and what the hero wears or has been given has its say. */
export function afterFight(state: CombatState, character: Character): CombatActionResult {
  let next = state, hero = character;
  if (hasPower(hero, 'silvanus-communion')) {
    hero = fitMaxHp(hero, { extra: COMMUNION });
    next = tell(worked(next, 'silvanus-communion'), t('combat.log.maxHpGained', { item: nameOf('silvanus-communion'), n: COMMUNION }));
  }
  const mend = (power: Power, amount: number) => {
    const healed = hasPower(hero, power) ? healOf(hero, amount) : 0;
    if (healed <= 0) return;
    hero = heal(hero, amount);
    next = tell(worked(next, power), t('combat.log.powerHeals', { item: nameOf(power), n: healed }));
  };
  mend('band-of-renewal', Math.round((recall(state).lost ?? 0) / 2));
  mend('eos-ember', Math.round(hero.hp.max * EMBER_SHARE));
  const back = hasPower(hero, 'hecate-reserve') ? bestSpentSlot(hero, RESERVE_LEVEL) : undefined;
  if (back) {
    hero = patchSpellSlots(hero, { [back]: (hero.resources.spellSlots?.[back] ?? 0) + 1 });
    next = tell(worked(next, 'hecate-reserve'), t('combat.log.slotReturns', { item: nameOf('hecate-reserve'), level: back }));
  }
  return combatResult(next, hero);
}
