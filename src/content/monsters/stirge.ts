import { MonsterSchema, type Monster } from '../../schemas/monster';

export const STIRGE: Monster = MonsterSchema.parse({
  id: 'stirge',
  name: 'Stirge',
  cr: '1/8',
  size: 'tiny',
  creatureType: 'beast',
  ac: 14,
  maxHp: 14,
  speed: 10,
  abilityScores: { str: 4, dex: 16, con: 11, int: 2, wis: 8, cha: 6 },
  passivePerception: 9,
  actions: [
    {
      kind: 'attack',
      name: 'Blood Drain',
      attackBonus: 5,
      damage: '1d6+3',
      damageType: 'piercing',
      reach: 5,
      lifeDrain: 0.5,
    },
  ],
  flavorText:
    'Half bat, half mosquito and the size of a goose. It heals on the blood it drinks, so kill it quickly.',
});
