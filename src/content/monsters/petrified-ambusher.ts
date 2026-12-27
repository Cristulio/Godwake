import { MonsterSchema, type Monster } from '../../schemas/monster';

export const PETRIFIED_AMBUSHER: Monster = MonsterSchema.parse({
  id: 'petrified-ambusher',
  name: 'Petrified Ambusher',
  cr: '11',
  size: 'medium',
  creatureType: 'construct (petrified drow)',
  ac: 18,
  maxHp: 145,
  speed: 25,
  abilityScores: { str: 19, dex: 12, con: 18, int: 8, wis: 11, cha: 6 },
  passivePerception: 11,
  resistances: ['piercing', 'slashing'],
  actions: [
    {
      kind: 'attack',
      name: 'Stone Sword',
      attackBonus: 13,
      damage: '3d10+19',
      damageType: 'bludgeoning',
      reach: 5,
      telegraph: {
        chargeText:
          'The ambusher goes back to being a statue, with its sword raised. It moves next turn.',
      },
    },
    {
      kind: 'debuff',
      name: 'Stone Grip',
      condition: 'restrained',
      saveDC: 18,
      saveAbility: 'dex',
      durationRounds: 2,
    },
  ],
  flavorText:
    "One of Szendra's own people, turned to stone and set up as a statue. It waits until you walk past, then grabs you and sets hard.",
});
