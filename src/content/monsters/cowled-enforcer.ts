import { MonsterSchema, type Monster } from '../../schemas/monster';

export const COWLED_ENFORCER: Monster = MonsterSchema.parse({
  id: 'cowled-enforcer',
  name: 'Veiled Enforcer',
  cr: '2',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 14,
  maxHp: 46,
  speed: 30,
  abilityScores: { str: 9, dex: 14, con: 11, int: 17, wis: 12, cha: 11 },
  passivePerception: 11,
  actions: [
    {
      kind: 'attack',
      name: 'Force Bolt',
      attackBonus: 7,
      damage: '2d6+5',
      damageType: 'force',
      range: [60, 120],
    },
  ],
  resistances: ['fire'],
  flavorText:
    'The Veiled Court of Sudria sends them to collect debts and people. They ask once. Then the bolts start.',
});
