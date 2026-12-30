import { getSpell } from '../../../content/spells';
import { t } from '../../../i18n';
import type { Character } from '../../../types/character';
import { isWildShaped } from '../../character/derived';
import { hasPower } from '../../items/worn';
import { strikeOnce } from '../attack/playerAttack';
import { firstLiveMonsterId, type CastResult, type CastSpellContext } from '../spells/helpers';
import { attackTarget } from '../targets';
import { livingFoes, nameOf, tell, worked } from './memory';

/** Greenmantle Vestments: a spell cast in Wild Shape brings an attack with the claws. */
export const clawsFollow = (character: Readonly<Character>): boolean => hasPower(character, 'greenmantle-vestments-3');

/** The attack that comes with a spell, once the spell is done. It goes to whoever the spell was aimed at, or to the next one. */
export function clawsAfter({ character: caster, state: before, roller, spellId, targetId }: CastSpellContext, spell: CastResult): CastResult {
  const { state, character } = spell;
  if (!isWildShaped(caster) || !clawsFollow(character) || state.status !== 'active') return spell;
  const aimed = targetId ?? (getSpell(spellId).target === 'single' ? firstLiveMonsterId(before) : undefined);
  const target = livingFoes(state).find((foe) => foe.id === aimed) ?? attackTarget(state, character);
  if (!target) return spell;
  const told = tell(worked(state, 'greenmantle-vestments-3'), t('combat.log.clawsToo', { item: nameOf('greenmantle-vestments-3'), name: character.name }));
  return { ...spell, ...strikeOnce({ roller, character, state: told }, target.id) };
}
