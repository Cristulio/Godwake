import { MonsterSchema, type Monster } from '../../schemas/monster';

export const THE_UNWOUND: Monster = MonsterSchema.parse({
  id: 'the-unwound',
  name: 'The Unwound',
  cr: '8',
  size: 'medium',
  creatureType: 'aberration',
  ac: 17,
  maxHp: 120,
  speed: 35,
  abilityScores: { str: 19, dex: 16, con: 17, int: 6, wis: 8, cha: 5 },
  passivePerception: 9,
  resistances: ['force'],
  bossMechanic: 'battle-rage',
  actions: [
    {
      kind: 'multiattack',
      name: 'Flailing Threads',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Unraveling Strike',
      attackBonus: 9,
      damage: '2d8+5',
      damageType: 'force',
      reach: 5,
    },
  ],
  flavorText:
    "It wanted off the wheel, same as you, and got its wish. Now it's coming apart, and it hits harder the worse it gets.",
});
