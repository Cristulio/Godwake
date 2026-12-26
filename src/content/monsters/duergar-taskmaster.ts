import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DUERGAR_TASKMASTER: Monster = MonsterSchema.parse({
  id: 'duergar-taskmaster',
  name: 'Duergar Taskmaster',
  cr: '2',
  size: 'medium',
  creatureType: 'humanoid (duergar)',
  ac: 16,
  maxHp: 46,
  speed: 25,
  abilityScores: { str: 16, dex: 11, con: 14, int: 11, wis: 10, cha: 9 },
  passivePerception: 10,
  resistances: ['poison'],
  actions: [
    {
      kind: 'attack',
      name: 'Iron Mace',
      attackBonus: 6,
      damage: '2d6+4',
      damageType: 'bludgeoning',
      reach: 5,
    },
    {
      kind: 'summon',
      name: 'Fetch a Goblin',
      summonDefId: 'goblin',
      count: 1,
      maxActive: 2,
      cooldownRounds: 2,
    },
  ],
  flavorText:
    "Thirty years running the same cell block, and never short of hands. Give him time and he'll drag in one goblin after another.",
});
