import { MonsterSchema, type Monster } from '../../schemas/monster';

export const KOBOLD: Monster = MonsterSchema.parse({
  id: 'kobold',
  name: 'Kobold',
  cr: '1/8',
  size: 'small',
  creatureType: 'humanoid (kobold)',
  ac: 12,
  maxHp: 14,
  speed: 30,
  abilityScores: { str: 7, dex: 15, con: 9, int: 8, wis: 7, cha: 8 },
  passivePerception: 8,
  actions: [
    {
      kind: 'attack',
      name: 'Bone Spear',
      attackBonus: 5,
      damage: '1d6+2',
      damageType: 'piercing',
      reach: 5,
    },
  ],
  flavorText:
    'A yapping little lizard with a bone spear. The cellars under Harrowgate Manor are full of them, so look around for the others.',
});
