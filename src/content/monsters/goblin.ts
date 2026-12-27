import { MonsterSchema, type Monster } from '../../schemas/monster';

export const GOBLIN: Monster = MonsterSchema.parse({
  id: 'goblin',
  name: 'Goblin',
  cr: '1/4',
  size: 'small',
  creatureType: 'humanoid (goblinoid)',
  ac: 15,
  maxHp: 14,
  speed: 30,
  abilityScores: { str: 8, dex: 14, con: 10, int: 10, wis: 8, cha: 8 },
  passivePerception: 9,
  actions: [
    {
      kind: 'attack',
      name: 'Scimitar',
      attackBonus: 4,
      damage: '1d6+2',
      damageType: 'slashing',
      reach: 5,
    },
  ],
  flavorText:
    'Small, mean and always hungry. The mage pays his guards in food, and a goblin will do a lot for a second helping.',
});
