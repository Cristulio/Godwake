import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SLAVER_CUIRASSIER: Monster = MonsterSchema.parse({
  id: 'slaver-cuirassier',
  name: 'Slaver Cuirassier',
  cr: '2',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 16,
  maxHp: 52,
  speed: 25,
  abilityScores: { str: 15, dex: 11, con: 14, int: 10, wis: 11, cha: 9 },
  passivePerception: 10,
  actions: [
    {
      kind: 'attack',
      name: 'Longsword',
      attackBonus: 6,
      damage: '2d8+4',
      damageType: 'slashing',
      reach: 5,
    },
  ],
  flavorText:
    "Stormhaven's slavers buy him the best armor money can get. The chain on his belt is your size.",
});
