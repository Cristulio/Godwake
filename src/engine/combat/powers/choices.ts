import { getLocalizedMonsterActionName, t } from '../../../i18n';
import type { Character } from '../../../types/character';
import type { CombatState, MonsterInstance } from '../../../types/combat';
import { hasPower } from '../../items/worn';
import { selectMonsterIntent } from '../attack/monsterIntent';
import { isPlayerParalyzed } from '../holdPerson';
import { combatResult, type CombatActionResult } from '../types';
import { attachCombatVfx } from '../vfx';
import { heroesTurn, isSpent, livingFoes, nameOf, patchFoe, recall, remember, spend, tell, worked } from './memory';
import { moveMade } from './moves';

/** Enemies with a charged attack on the way. */
export const preparing = (state: CombatState): MonsterInstance[] => livingFoes(state).filter((foe) => foe.pendingTelegraph);

/** Small Bell: once a fight, on the hero's turn, while an enemy prepares a charged attack. */
export function canRingBell(state: CombatState, character: Readonly<Character>): boolean {
  return (
    hasPower(character, 'small-bell') &&
    !isSpent(state, 'small-bell') &&
    state.status === 'active' &&
    heroesTurn(state) &&
    !isPlayerParalyzed(character) &&
    preparing(state).length > 0
  );
}

/** Every charged attack being prepared is lost. It costs no action. */
export function ringBell(ctx: { state: CombatState; character: Character }): CombatActionResult {
  const { state, character } = ctx;
  if (!canRingBell(state, character)) return combatResult(state, character);
  let next = tell(attachCombatVfx(spend(worked(state, 'small-bell'), 'small-bell'), 'song-pulse', 'player'), t('combat.log.ringsBell', { name: character.name, item: nameOf('small-bell') }), 'narration');
  for (const foe of preparing(state)) {
    const stopped = patchFoe(next, foe.id, { pendingTelegraph: undefined });
    next = patchFoe(stopped, foe.id, { intent: foe.intent && selectMonsterIntent({ ...foe, pendingTelegraph: undefined }, stopped, character) });
    next = tell(next, t('combat.log.chargeCollapse', { name: foe.displayName, action: getLocalizedMonsterActionName(foe.defId, foe.pendingTelegraph!.actionName) }));
  }
  return moveMade(ctx, combatResult(next, character), 'small-bell');
}

/** Hunter's Eye: the enemy can be changed once, on the first turn and before the first move. */
export function canChoosePrey(state: CombatState, character: Readonly<Character>): boolean {
  return hasPower(character, 'hunters-eye') && !recall(state).preySettled && state.status === 'active' && state.round === 1 && heroesTurn(state);
}

export function choosePrey(state: CombatState, character: Readonly<Character>, targetId: string): CombatState {
  const foe = livingFoes(state).find((q) => q.id === targetId);
  if (!foe || !canChoosePrey(state, character)) return state;
  const chosen = remember(worked(state, 'hunters-eye'), { prey: targetId, preySettled: true });
  return tell(chosen, t('combat.log.preyChosen', { item: nameOf('hunters-eye'), target: foe.displayName }));
}

/** Blindfold: the screens must not say what the enemies will do. */
export const intentsHidden = (character: Readonly<Character>): boolean => hasPower(character, 'blindfold');

/** The fight as somebody with the Blindfold on sees it. */
export const withoutPlans = (state: CombatState): CombatState => ({
  ...state,
  combatants: state.combatants.map((c) => (c.kind === 'monster' && c.instance.intent ? { ...c, instance: { ...c.instance, intent: undefined } } : c)),
});
