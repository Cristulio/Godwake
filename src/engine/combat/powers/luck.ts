import { t } from '../../../i18n';
import type { Character } from '../../../types/character';
import type { CombatState } from '../../../types/combat';
import { hasPower } from '../../items/worn';
import { loseHealth } from '../attack/damage';
import { combatResult, patchHp, type CombatActionResult } from '../types';
import { heroesTurn, isDone, isLucky, nameOf, setDone, tell, worked } from './memory';

const COIN_CHANCE = 50;

/** Tyche's Coin: whether a miss is tried again at once. One more attack a turn at most. */
export const coinFalls = (state: CombatState, character: Readonly<Character>): boolean =>
  state.status === 'active' && heroesTurn(state) && hasPower(character, 'tyche-coin') && !isDone(state, 'tyche-coin') && isLucky(COIN_CHANCE);

export const coinFell = (state: CombatState, character: Readonly<Character>): CombatState =>
  tell(setDone(worked(state, 'tyche-coin'), 'tyche-coin'), t('combat.log.attacksAgain', { item: nameOf('tyche-coin'), name: character.name }));

/** Tyche's Coin, for a weapon. */
export function tossCoin(before: { state: CombatState }, after: CombatActionResult, strike: (now: CombatActionResult) => CombatActionResult): CombatActionResult {
  const miss = after.state.lastAttack;
  if (!miss || miss.hit || miss.id === before.state.lastAttack?.id || !coinFalls(after.state, after.character)) return after;
  const again = strike(combatResult(coinFell(after.state, after.character), after.character));
  const second = again.state.lastAttack;
  // Both go to the screen, or the second would hide the first.
  return second && second.id !== miss.id ? { ...again, state: { ...again.state, attackEvents: [miss, second] } } : again;
}

const OWN_BLOW = 0.05, WORST_FACES = 3;

/** Gambler's Soul: a 1, 2 or 3 on the hero's die takes some of his HP, but never the last. */
export function hurtByOwnDie(state: CombatState, character: Character, face: number): CombatActionResult {
  if (face > WORST_FACES || state.status !== 'active' || character.hp.current <= 0 || !hasPower(character, 'gamblers-soul')) return combatResult(state, character);
  const blow = Math.max(1, Math.round(character.hp.max * OWN_BLOW));
  const spare = character.hp.temp + character.hp.current - 1;
  const told = tell(worked(state, 'gamblers-soul'), t('combat.log.hurtsSelf', { item: nameOf('gamblers-soul'), name: character.name, n: Math.min(blow, spare) }), 'damage');
  return spare <= 0 ? combatResult(told, patchHp(character, { current: 1 })) : loseHealth(told, character, Math.min(blow, spare));
}
