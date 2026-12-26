import { MonsterSchema, type Monster } from '../../schemas/monster';

export const THE_UNINDEXED: Monster = MonsterSchema.parse({
  id: 'the-unindexed',
  name: 'The Unindexed',
  cr: '9',
  size: 'medium',
  creatureType: 'aberration',
  ac: 18,
  maxHp: 134,
  speed: 35,
  abilityScores: { str: 19, dex: 16, con: 18, int: 7, wis: 8, cha: 6 },
  passivePerception: 9,
  resistances: ['acid'],
  bossMechanic: 'battle-rage',
  actions: [
    {
      kind: 'multiattack',
      name: 'Too Many Hands',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Errata',
      attackBonus: 10,
      damage: '2d8+6',
      damageType: 'acid',
      reach: 5,
    },
  ],
  flavorText:
    "It read everything down here and one body couldn't hold it, so it grew more arms. It hits harder once it's hurt.",
});
