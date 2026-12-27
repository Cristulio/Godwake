import { getMonster } from '../content/monsters';
import { getClass } from '../content/classes';
import { createCombat, _resetMonsterInstanceCounter, type CreateCombatInput } from '../engine/combat/createCombat';
import { longRest } from '../engine/character/actions';
import { buildPlayerCharacter, presetCreationInput } from '../engine/character/defaultCharacter';
import { applyLevelUp } from '../engine/character/leveling';
import { setActiveRoller, type DiceRoller } from '../engine/dice';
import type { ClassId } from '../schemas/ids';
import type { Character, ClassResources } from '../types/character';
import type { CombatState, MonsterCombatant, MonsterInstance } from '../types/combat';

type HeroPatch = Omit<Partial<Character>, 'resources'> & { resources?: Partial<ClassResources> };

/** The class's preset hero, levelled and rested. */
export function makeHero(classId: ClassId, level = 1, patch: HeroPatch = {}): Character {
  let hero = buildPlayerCharacter(presetCreationInput(classId));
  while (hero.level < level) {
    if (patch.subclassId && hero.level + 1 >= getClass(classId).subclassLevel) {
      hero = { ...hero, subclassId: patch.subclassId };
    }
    hero = applyLevelUp(hero);
  }
  hero = longRest(hero);
  return { ...hero, ...patch, resources: { ...hero.resources, ...patch.resources } };
}

/** Open a fight on a fixed seed. */
export function openFight(
  character: Character,
  monsterIds: string[],
  options: Partial<CreateCombatInput> & { seed?: number } = {},
): { roller: DiceRoller; state: CombatState; character: Character } {
  const { seed = 1, ...input } = options;
  _resetMonsterInstanceCounter();
  const roller = setActiveRoller(seed);
  const monsters = monsterIds.map((id) => ({ def: getMonster(id) }));
  return { roller, ...createCombat({ roller, character, monsters, ...input }) };
}

export function foes(state: CombatState): MonsterCombatant[] {
  return state.combatants.filter((c): c is MonsterCombatant => c.kind === 'monster');
}

export function patchFoe(state: CombatState, index: number, patch: Partial<MonsterInstance>): CombatState {
  const { id } = foes(state)[index];
  return {
    ...state,
    combatants: state.combatants.map((c) =>
      c.kind === 'monster' && c.id === id ? { ...c, instance: { ...c.instance, ...patch } } : c,
    ),
  };
}
