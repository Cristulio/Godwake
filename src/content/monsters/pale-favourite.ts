import { MonsterSchema, type Monster } from '../../schemas/monster';

export const PALE_FAVOURITE: Monster = MonsterSchema.parse({
  id: 'pale-favourite',
  name: 'Pale Favourite',
  cr: '10',
  size: 'medium',
  creatureType: 'undead',
  ac: 18,
  maxHp: 130,
  speed: 30,
  abilityScores: { str: 14, dex: 17, con: 16, int: 12, wis: 13, cha: 20 },
  passivePerception: 13,
  resistances: ['psychic', 'necrotic'],
  actions: [
    {
      kind: 'attack',
      name: 'Draining Hug',
      attackBonus: 12,
      damage: '3d12+20',
      damageType: 'psychic',
      reach: 5,
      lifeDrain: 0.5,
      telegraph: {
        chargeText:
          'The favourite opens its arms and walks toward you, smiling. The hug comes next turn.',
      },
    },
  ],
  flavorText:
    'Once the most admired face at court. It hugs everyone who comes in, and only one of you feels better afterwards.',
});
