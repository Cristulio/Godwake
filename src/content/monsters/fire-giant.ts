import { MonsterSchema, type Monster } from '../../schemas/monster';

export const FIRE_GIANT: Monster = MonsterSchema.parse({
  id: 'fire-giant',
  name: 'Fire Giant',
  cr: '12',
  size: 'huge',
  creatureType: 'giant',
  ac: 20,
  maxHp: 240,
  speed: 30,
  abilityScores: { str: 24, dex: 11, con: 21, int: 10, wis: 14, cha: 11 },
  passivePerception: 14,
  resistances: ['fire'],
  actions: [
    {
      kind: 'multiattack',
      name: 'Two Big Swings',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Burning Greatsword',
      attackBonus: 13,
      damage: '2d10+8',
      damageType: 'fire',
      reach: 10,
    },
  ],
  flavorText:
    'A sword as long as a cart, and two swings a turn. Hargan-Vor brought enough of these to surround the city.',
});
