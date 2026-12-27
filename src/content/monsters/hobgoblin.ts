import { MonsterSchema, type Monster } from '../../schemas/monster';

export const HOBGOBLIN: Monster = MonsterSchema.parse({
  id: 'hobgoblin',
  name: 'Hobgoblin Soldier',
  cr: '1/2',
  size: 'medium',
  creatureType: 'humanoid (goblinoid)',
  ac: 18,
  maxHp: 24,
  speed: 30,
  abilityScores: { str: 13, dex: 12, con: 12, int: 10, wis: 10, cha: 9 },
  passivePerception: 10,
  actions: [
    {
      kind: 'attack',
      name: 'Longsword',
      attackBonus: 6,
      damage: '1d10+3',
      damageType: 'slashing',
      reach: 5,
    },
  ],
  flavorText:
    "A goblin's bigger, tidier cousin, trained to fight behind a shield. He'll wait all day for you to make the first mistake.",
});
