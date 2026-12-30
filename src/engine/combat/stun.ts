import { getMonster } from '../../content/monsters';
import { t } from '../../i18n';
import { abilityModifier } from '../../types/abilities';
import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import type { DiceRoller } from '../dice';
import { appendLog } from './log';
import { monkKiSaveDC } from './monk';
import { attachCombatVfx } from './vfx';

/**
 * A monk's blow makes this foe save on Constitution or lose its next turn.
 * Bosses and elites roll with advantage (resolute will) rather than being immune.
 */
export function stunUnlessSaved(
  state: CombatState,
  character: Readonly<Character>,
  targetId: string,
  roller: DiceRoller,
): { state: CombatState; stunned: boolean } {
  const target = state.combatants.find((c) => c.id === targetId);
  if (target?.kind !== 'monster' || target.instance.hp.current <= 0) return { state, stunned: false };
  const dc = monkKiSaveDC(character);
  const conMod = abilityModifier(getMonster(target.instance.defId).abilityScores.con ?? 10);
  const resoluteWill = (target.instance.legendaryResistances ?? 0) > 0;
  const save = roller.d20(resoluteWill ? 'advantage' : 'normal', conMod);
  const success = save.total >= dc;
  let nextState = appendLog(state, {
    id: state.log.length + 1,
    kind: 'roll',
    text: t('combat.log.stunSaveRoll', {
      target: target.instance.displayName,
      resolute: resoluteWill ? t('combat.f.resoluteAdv') : '',
      mod: `${conMod >= 0 ? '+' : ''}${conMod}`,
      total: save.total,
      dc,
      result: success ? t('combat.f.success') : t('combat.f.fail'),
    }),
  });
  if (success) return { state: nextState, stunned: false };
  nextState = {
    ...nextState,
    combatants: nextState.combatants.map((c) => {
      if (c.kind !== 'monster' || c.id !== targetId) return c;
      return { ...c, instance: { ...c.instance, staggeredTurns: 1 } };
    }),
  };
  nextState = appendLog(nextState, {
    id: nextState.log.length + 1,
    kind: 'system',
    text: t('combat.log.stunned', { target: target.instance.displayName }),
  });
  // The stun is the story of this blow: the palm flash and dizzy star spin
  // replace the plain jab (one event slot, the later attach wins).
  return { state: attachCombatVfx(nextState, 'stun-burst', 'player', targetId), stunned: true };
}
