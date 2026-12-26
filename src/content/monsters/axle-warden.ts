import { MonsterSchema, type Monster } from '../../schemas/monster';

export const AXLE_WARDEN: Monster = MonsterSchema.parse({
  id: 'axle-warden',
  name: 'Axle-Warden',
  cr: '9',
  size: 'large',
  creatureType: 'construct',
  ac: 18,
  maxHp: 152,
  speed: 30,
  abilityScores: { str: 20, dex: 11, con: 18, int: 9, wis: 14, cha: 12 },
  passivePerception: 12,
  resistances: ['bludgeoning', 'necrotic'],
  actions: [
    {
      kind: 'summon',
      name: 'Turn the Wheel',
      summonDefId: 'threadbare-penitent',
      count: 1,
      maxActive: 1,
      minRound: 2,
      cooldownRounds: 5,
    },
    {
      kind: 'attack',
      name: 'Wheel Hammer',
      attackBonus: 10,
      damage: '2d10+6',
      damageType: 'bludgeoning',
      reach: 10,
    },
  ],
  flavorText:
    'A brass machine built to keep the wheel turning. Now and then it turns the wheel by hand, and a penitent falls out.',
});
