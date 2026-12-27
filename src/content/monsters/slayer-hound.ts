import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SLAYER_HOUND: Monster = MonsterSchema.parse({
  id: 'slayer-hound',
  name: 'Slayer Hound',
  cr: '4',
  size: 'medium',
  creatureType: 'beast (magical)',
  ac: 15,
  maxHp: 62,
  speed: 50,
  abilityScores: { str: 17, dex: 15, con: 14, int: 3, wis: 12, cha: 6 },
  passivePerception: 14,
  actions: [
    {
      kind: 'attack',
      name: 'Rending Bite',
      attackBonus: 8,
      damage: '2d8+6',
      damageType: 'piercing',
      reach: 5,
    },
  ],
  flavorText: 'The Veiled Court breeds it to run down escaped prisoners. Nobody has escaped twice.',
});
