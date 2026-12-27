import { MonsterSchema, type Monster } from '../../schemas/monster';

export const REBORN_HUSK: Monster = MonsterSchema.parse({
  id: 'reborn-husk',
  name: 'Reborn Husk',
  cr: '3',
  size: 'medium',
  creatureType: 'undead',
  ac: 13,
  maxHp: 46,
  speed: 30,
  abilityScores: { str: 14, dex: 11, con: 15, int: 6, wis: 9, cha: 5 },
  passivePerception: 9,
  resistances: ['necrotic'],
  actions: [
    {
      kind: 'attack',
      name: 'Draining Claw',
      attackBonus: 7,
      damage: '2d6+4',
      damageType: 'necrotic',
      reach: 5,
      lifeDrain: 0.5,
    },
  ],
  flavorText:
    'It has died many times, and you can count them by the glowing stitches. It drinks life from you to pay for the next one.',
});
