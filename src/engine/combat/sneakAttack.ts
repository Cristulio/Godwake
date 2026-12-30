import type { Character } from '../../types/character';
import type { CombatState, MonsterCombatant } from '../../types/combat';
import { getItem } from '../../content/items';
import { characterHasMechanic } from '../character/derived';

/** The dagger, and every blade that handles like one. */
export function isDagger(itemId: string | undefined): boolean {
  const item = itemId === undefined ? undefined : getItem(itemId);
  return item?.kind === 'weapon' && (item.countsAs ?? item.id) === 'dagger';
}

export type SneakAngle = 'feint' | 'advantage' | 'opener' | 'dagger' | 'always' | 'fresh' | 'duel' | 'wounded';

/**
 * Why the rogue's next weapon hit on this foe would be a Sneak Attack, or null
 * when it wouldn't. The attack and the panel both ask here. The caller keeps
 * the limit of one a turn.
 */
export function sneakAngle(
  character: Readonly<Character>,
  state: CombatState,
  foe: MonsterCombatant,
  weaponId: string | undefined,
): SneakAngle | null {
  const { current, max } = foe.instance.hp;
  if (character.nextAttackForceSneak) return 'feint';
  if (character.nextAttackAdvantage) return 'advantage';
  if (!state.playerHasAttacked) return 'opener';
  if (isDagger(weaponId)) return 'dagger';
  if (characterHasMechanic(character, 'swashbuckler')) return 'always';
  if (characterHasMechanic(character, 'assassin') && current >= max) return 'fresh';
  const alone = state.combatants.filter((c) => c.kind === 'monster' && c.instance.hp.current > 0).length === 1;
  if (alone && characterHasMechanic(character, 'rakish-duelist')) return 'duel';
  return current <= max / 2 ? 'wounded' : null;
}
