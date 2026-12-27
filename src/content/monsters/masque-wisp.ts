import { MonsterSchema, type Monster } from '../../schemas/monster';

export const MASQUE_WISP: Monster = MonsterSchema.parse({
  id: 'masque-wisp',
  name: 'Masque-Wisp',
  cr: '8',
  size: 'medium',
  creatureType: 'undead',
  ac: 17,
  maxHp: 98,
  speed: 30,
  abilityScores: { str: 13, dex: 18, con: 15, int: 11, wis: 12, cha: 17 },
  passivePerception: 12,
  resistances: ['psychic', 'necrotic'],
  actions: [
    {
      kind: 'attack',
      name: 'Thin Blade',
      attackBonus: 11,
      damage: '2d10+7',
      damageType: 'piercing',
      reach: 5,
    },
  ],
  flavorText: 'A painted mask and a dress, with nobody in them. It curtsies before it stabs you.',
});
