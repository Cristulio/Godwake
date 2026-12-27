import { MonsterSchema, type Monster } from '../../schemas/monster';

export const GOBLIN_WARDEN: Monster = MonsterSchema.parse({
  id: 'goblin-warden',
  name: 'Goblin Warden',
  cr: '1',
  size: 'small',
  creatureType: 'humanoid (goblinoid)',
  ac: 15,
  maxHp: 18,
  speed: 30,
  abilityScores: { str: 13, dex: 12, con: 12, int: 10, wis: 10, cha: 10 },
  passivePerception: 10,
  actions: [
    {
      kind: 'attack',
      name: 'Iron Mace',
      attackBonus: 5,
      damage: '1d10+3',
      damageType: 'bludgeoning',
      reach: 5,
    },
    {
      kind: 'summon',
      name: 'Whistle for Help',
      summonDefId: 'goblin',
      count: 1,
      maxActive: 1,
      once: true,
      minRound: 2,
    },
  ],
  flavorText:
    'The jailer of the Iron Cells, with a mace in one hand and a lantern in the other. Once the fight gets going he can whistle up another goblin.',
});
