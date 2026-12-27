import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SHADOW_HOUND: Monster = MonsterSchema.parse({
  id: 'shadow-hound',
  name: 'Shadow Hound',
  cr: '1',
  size: 'medium',
  creatureType: 'fey (beast)',
  ac: 15,
  maxHp: 34,
  speed: 40,
  abilityScores: { str: 14, dex: 15, con: 12, int: 4, wis: 13, cha: 6 },
  passivePerception: 13,
  actions: [
    {
      kind: 'attack',
      name: 'Lunging Bite',
      attackBonus: 6,
      damage: '3d6+11',
      damageType: 'piercing',
      reach: 5,
      telegraph: {
        chargeText:
          'The hound goes flat on the floor with all four legs bent. It lunges next turn.',
      },
    },
  ],
  resistances: ['cold', 'necrotic'],
  flavorText:
    "A black hound that doesn't breathe. The Veiled Court breeds them, and the kennel boys never last a year.",
});
