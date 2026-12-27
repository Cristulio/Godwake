import { MonsterSchema, type Monster } from '../../schemas/monster';

export const LOOM_APOSTLE: Monster = MonsterSchema.parse({
  id: 'loom-apostle',
  name: 'Loom-Apostle',
  cr: '7',
  size: 'medium',
  creatureType: 'aberration',
  ac: 17,
  maxHp: 96,
  speed: 30,
  abilityScores: { str: 12, dex: 14, con: 15, int: 14, wis: 18, cha: 16 },
  passivePerception: 14,
  resistances: ['radiant', 'necrotic'],
  actions: [
    {
      kind: 'sustain',
      name: 'Mend Thread',
      target: 'ally',
      heal: '3d6',
      wardTempHp: 16,
      cooldownRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Pale Fire',
      attackBonus: 8,
      damage: '2d6+4',
      damageType: 'radiant',
      reach: 5,
    },
  ],
  flavorText:
    "He mends whatever you cut, as long as it isn't himself. His hands are stained with the Loom's dye and he shows them off.",
});
