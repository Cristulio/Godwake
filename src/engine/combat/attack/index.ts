export { applyDamage, evaluateCombatEnd, logTraitNote, wardLabel, type TypedDamage } from './damage';
export {
  playerAttack,
  attackWeaponId,
  sneakAttackDiceForLevel,
  weaponDamageDice,
  type AttackContext,
} from './playerAttack';
export { monsterAttack } from './monsterAttack';
export {
  refreshMonsterIntents,
  selectMonsterIntent,
  resolveIntentAction,
} from './monsterIntent';
export type { CombatActionResult } from '../types';
