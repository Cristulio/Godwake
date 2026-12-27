import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DROWNED_ACOLYTE: Monster = MonsterSchema.parse({
  id: 'drowned-acolyte',
  name: 'Drowned Acolyte',
  cr: '7',
  size: 'medium',
  creatureType: 'undead',
  ac: 17,
  maxHp: 96,
  speed: 30,
  abilityScores: { str: 17, dex: 12, con: 17, int: 8, wis: 9, cha: 6 },
  passivePerception: 9,
  resistances: ['cold', 'necrotic'],
  actions: [
    {
      kind: 'multiattack',
      name: 'In Duplicate',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Wet Grasp',
      attackBonus: 9,
      damage: '1d10+5',
      damageType: 'cold',
      reach: 5,
    },
  ],
  flavorText:
    'It drowned at its desk and never noticed. It puts the pen down, hits you twice and goes back to copying.',
});
