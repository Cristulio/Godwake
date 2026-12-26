import { MonsterSchema, type Monster } from '../../schemas/monster';

export const AVATAR_OF_WRATH: Monster = MonsterSchema.parse({
  id: 'avatar-of-wrath',
  name: 'Avatar of Wrath',
  cr: '11',
  size: 'large',
  creatureType: 'fiend (sin-manifestation)',
  ac: 19,
  maxHp: 200,
  speed: 40,
  abilityScores: { str: 20, dex: 15, con: 19, int: 10, wis: 11, cha: 16 },
  passivePerception: 11,
  resistances: ['fire', 'bludgeoning', 'slashing'],
  bossMechanic: 'battle-rage',
  actions: [
    {
      kind: 'multiattack',
      name: 'Angry Flurry',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Burning Fist',
      attackBonus: 13,
      damage: '2d10+8',
      damageType: 'fire',
      reach: 10,
    },
  ],
  flavorText:
    "The trial of Wrath. It hits twice a turn, harder once it's bleeding, and it would love for you to lose your temper too.",
});
