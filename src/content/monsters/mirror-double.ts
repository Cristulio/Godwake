import { MonsterSchema, type Monster } from '../../schemas/monster';

export const MIRROR_DOUBLE: Monster = MonsterSchema.parse({
  id: 'mirror-double',
  name: 'Mirror-Double',
  cr: '8',
  size: 'medium',
  creatureType: 'construct',
  ac: 18,
  maxHp: 90,
  speed: 30,
  abilityScores: { str: 16, dex: 16, con: 14, int: 8, wis: 11, cha: 10 },
  passivePerception: 11,
  resistances: ['psychic', 'force'],
  actions: [
    {
      kind: 'attack',
      name: 'Your Own Strike',
      attackBonus: 12,
      damage: '3d10+19',
      damageType: 'slashing',
      reach: 5,
      telegraph: {
        chargeText:
          'Your reflection takes your stance and waits for you to blink. It strikes next turn.',
      },
    },
  ],
  flavorText:
    'Your reflection, with your stance and your weapon. It knows your tricks because you practiced them in front of it.',
});
