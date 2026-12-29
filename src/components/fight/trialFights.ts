import { getClass } from '../../content/classes';
import { getMonster } from '../../content/monsters';
import { withResetActionEconomy, longRest } from '../../engine/character/actions';
import { buildPlayerCharacter, presetCreationInput } from '../../engine/character/defaultCharacter';
import { applyLevelUp } from '../../engine/character/leveling';
import { createCombat } from '../../engine/combat';
import { setActiveRoller } from '../../engine/dice';
import type { ClassId } from '../../schemas/ids';
import type { Character } from '../../types/character';
import type { CombatState, MonsterInstance } from '../../types/combat';

const LEVEL = 3;
export const HEROES: ClassId[] = ['fighter', 'ranger', 'wizard'];

/**
 * Tuned for heroes of level 3 who come in rested. As they are, the first three beat the fighter one time in four on Auto,
 * and then nobody sees the choice of three. The usual Karzok never wins; this one takes about one in ten.
 */
export const FIGHTS = [
  { foes: ['goblin', 'skeleton', 'plaguebound-cur'], scene: 'combat' as const, title: 'fight.trial.first', health: (max: number) => Math.round(max * 0.8), strength: 0.8 },
  { foes: ['duergar-ilyich'], scene: 'boss' as const, title: 'fight.trial.second', health: () => 64, strength: 1.5 },
];

export function trialHero(classId: ClassId): Character {
  let c = buildPlayerCharacter(presetCreationInput(classId));
  while (c.level < LEVEL) c = applyLevelUp(c.level + 1 >= getClass(classId).subclassLevel ? { ...c, subclassId: getClass(classId).subclasses[0].id } : c);
  return longRest(c);
}

export function openTrialFight(hero: Character, n: 0 | 1, seed: string, nameOf = (id: string) => getMonster(id).name): { state: CombatState; character: Character } {
  const { foes, scene, health, strength } = FIGHTS[n];
  const opened = createCombat({ roller: setActiveRoller(seed), character: withResetActionEconomy(longRest(hero)), monsters: foes.map((id) => ({ def: getMonster(id), displayName: nameOf(id) })), chapter: 1, isBoss: scene === 'boss' });
  const tuned = (q: MonsterInstance): MonsterInstance => ({ ...q, hp: { max: health(q.hp.max), current: health(q.hp.max), temp: 0 }, damageMult: strength });
  return { character: opened.character, state: { ...opened.state, combatants: opened.state.combatants.map((q) => (q.kind === 'monster' ? { ...q, instance: tuned(q.instance) } : q)) } };
}
