import { MonsterSchema, type Monster } from '../../schemas/monster';

export const PALACE_GOLEM: Monster = MonsterSchema.parse({
  id: 'palace-golem',
  name: 'Palace Golem',
  cr: '11',
  size: 'large',
  creatureType: 'construct',
  ac: 20,
  maxHp: 190,
  speed: 25,
  abilityScores: { str: 21, dex: 9, con: 20, int: 3, wis: 11, cha: 1 },
  passivePerception: 10,
  immunities: ['poison', 'psychic'],
  resistances: ['piercing', 'slashing'],
  actions: [
    {
      kind: 'multiattack',
      name: 'Wide Sweep',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Stone Slam',
      attackBonus: 13,
      damage: '2d10+8',
      damageType: 'bludgeoning',
      reach: 5,
    },
  ],
  flavorText:
    'The elves ordered it to let nobody into the palace and forgot to mention guests. It swings twice a turn.',
});
