import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { t } from '../../i18n';
import { hasPower } from '../items/worn';
import { isPlayerParalyzed } from './holdPerson';
import { appendLog } from './log';
import { gainTempHp } from '../character/heal';
import { heroesTurn, isSpent, nameOf, recall, recallTurn, remember, spend, tell, worked } from './powers/memory';
import { moveMade } from './powers/moves';
import { combatResult, patchActionEconomy, type CombatActionResult } from './types';
import { attachCombatVfx } from './vfx';

/** What a foe off balance takes from every hit, next to the usual. */
export const OFF_BALANCE_MULT = 2;

/** Dead Man's Boots: after a kill, for the rest of that turn. */
export function guardIsFree(state: CombatState, character: Readonly<Character>): boolean {
  return (recallTurn(state).kills ?? 0) > 0 && heroesTurn(state) && hasPower(character, 'dead-mans-boots');
}

export function canGuard(state: CombatState, character: Readonly<Character>): boolean {
  return (
    state.status === 'active' &&
    // Swings of an attack with more to come: the action is already taken.
    (guardIsFree(state, character) || (!character.actionEconomy.actionUsed && (state.playerAttacksThisTurn ?? 0) === 0)) &&
    character.guarding !== true &&
    !isPlayerParalyzed(character)
  );
}

/** The hero's turn comes round and the guard goes down. Argus's Rampart keeps it up for one turn more. */
export function lowerGuard(state: CombatState, character: Character): CombatActionResult {
  if (!character.guarding) return combatResult(state, character);
  return recall(state).guardAgain ? combatResult(remember(state, { guardAgain: false }), character) : combatResult(state, { ...character, guarding: false });
}

const AEGIS_SHARE = 0.1;

/**
 * Guard: the action goes into cover instead of an attack. Every blow does half
 * damage until the hero's next turn (applyDamage), and a foe that spends a
 * charged blow on the guard is off balance during that turn (monsterAttack).
 */
export function guard(ctx: { state: CombatState; character: Character }): CombatActionResult {
  const { state, character } = ctx;
  if (!canGuard(state, character)) return combatResult(state, character);
  const free = guardIsFree(state, character);
  const logged = appendLog(state, {
    id: state.log.length + 1,
    kind: 'narration',
    text: t('combat.log.guard', { name: character.name }),
  });
  let guarded = attachCombatVfx(free ? worked(logged, 'dead-mans-boots') : logged, 'shield', 'player');
  if (hasPower(character, 'the-patient-man')) guarded = remember(guarded, { afterGuard: true });
  if (hasPower(character, 'ironheart-brooch') && !isSpent(guarded, 'ironheart-brooch')) {
    guarded = remember(spend(worked(guarded, 'ironheart-brooch'), 'ironheart-brooch'), { fullGuard: true });
  }
  if (hasPower(character, 'argus-rampart')) guarded = remember(worked(guarded, 'argus-rampart'), { guardAgain: true });
  let hero: Character = { ...(free ? character : patchActionEconomy(character, { actionUsed: true })), guarding: true };
  if (hasPower(hero, 'argus-aegis')) {
    const shield = Math.round(hero.hp.max * AEGIS_SHARE), girded = gainTempHp(hero, shield);
    if (girded !== hero) guarded = tell(worked(guarded, 'argus-aegis'), t('combat.log.powerTempHp', { item: nameOf('argus-aegis'), n: shield }));
    hero = girded;
  }
  return moveMade(ctx, combatResult(guarded, hero), 'guard');
}
