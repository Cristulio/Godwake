import { getClass } from '../../content/classes';
import { getMonster } from '../../content/monsters';
import { withResetActionEconomy, longRest } from '../../engine/character/actions';
import { buildPlayerCharacter, presetCreationInput } from '../../engine/character/defaultCharacter';
import { applyLevelUp } from '../../engine/character/leveling';
import { createCombat } from '../../engine/combat';
import { BASE_STABILISE_CHARGES } from '../../engine/combat/attack/damage';
import { refreshMonsterIntents } from '../../engine/combat/attack/monsterIntent';
import { setActiveRoller } from '../../engine/dice';
import type { ClassId } from '../../schemas/ids';
import type { Character } from '../../types/character';
import type { CombatState, MonsterInstance } from '../../types/combat';

const LEVEL = 3;
export const HEROES: ClassId[] = ['fighter', 'ranger', 'wizard'];

/**
 * Tuned for heroes of level 3 who come in rested and die when they fall. As they are, the first three beat the fighter too often
 * on Auto, and then nobody sees the choice of three. Karzok beats Auto about one time in ten with the fighter, two in ten with
 * the ranger and four in ten with the wizard, who is at their best against a crowd.
 */
export const FIGHTS = [
  { foes: ['goblin', 'skeleton', 'plaguebound-cur'], scene: 'combat' as const, title: 'fight.trial.first', health: (max: number) => Math.round(max * 0.85), strength: 0.75 },
  { foes: ['duergar-ilyich'], scene: 'boss' as const, title: 'fight.trial.second', health: () => 66, strength: 1.4 },
  // To see a crowd. The taskmaster calls more goblins when some fall.
  { foes: ['duergar-taskmaster', 'goblin', 'skeleton', 'plaguebound-cur', 'goblin', 'skeleton'], scene: 'combat' as const, title: 'fight.trial.crowd', health: (max: number) => Math.round(max * 0.5), strength: 0.3 },
];
export type TrialFight = 0 | 1 | 2;

export function trialHero(classId: ClassId): Character {
  let c = buildPlayerCharacter(presetCreationInput(classId));
  while (c.level < LEVEL) c = applyLevelUp(c.level + 1 >= getClass(classId).subclassLevel ? { ...c, subclassId: getClass(classId).subclasses[0].id } : c);
  // Here a killing blow kills. The two free saves at 1 HP leave the whole game with the new balance (step 3).
  // Guard already is the way to take less damage, so nobody needs a second one. The warrior swings twice from the start:
  // with one swing the ranger and the wizard did double the damage, and the same fight took the warrior ten rounds.
  const mechanics = { 'martial-defense': false, ...(classId === 'fighter' ? { 'extra-attack': true } : {}) };
  return { ...longRest(c), delveStabiliseBonus: -BASE_STABILISE_CHARGES, mechanics };
}

export function openTrialFight(hero: Character, n: TrialFight, seed: string, nameOf = (id: string) => getMonster(id).name): { state: CombatState; character: Character } {
  const { foes, scene, health, strength } = FIGHTS[n];
  // A blow finds its target by name, so two of a kind can't share one.
  const named = (id: string, i: number) => (foes.filter((f) => f === id).length > 1 ? `${nameOf(id)} ${'ABCDEF'[foes.slice(0, i).filter((f) => f === id).length]}` : nameOf(id));
  const opened = createCombat({ roller: setActiveRoller(seed), character: withResetActionEconomy(longRest(hero)), monsters: foes.map((id, i) => ({ def: getMonster(id), displayName: named(id, i) })), chapter: 1, isBoss: scene === 'boss' });
  const tuned = (q: MonsterInstance): MonsterInstance => ({ ...q, hp: { max: health(q.hp.max), current: health(q.hp.max), temp: 0 }, damageMult: strength });
  const state = { ...opened.state, combatants: opened.state.combatants.map((q) => (q.kind === 'monster' ? { ...q, instance: tuned(q.instance) } : q)) };
  // They had already said what they would do, with their old strength.
  return { character: opened.character, state: refreshMonsterIntents(state, opened.character) };
}
