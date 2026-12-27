import { MonsterSchema, type Monster } from '../../schemas/monster';

export const THRONE_ABISHAI: Monster = MonsterSchema.parse({
  id: 'throne-abishai',
  name: 'Throne Pitscale',
  cr: '12',
  size: 'medium',
  creatureType: 'fiend (devil)',
  ac: 20,
  maxHp: 190,
  speed: 40,
  abilityScores: { str: 18, dex: 15, con: 18, int: 12, wis: 14, cha: 16 },
  passivePerception: 14,
  resistances: ['fire', 'cold', 'poison'],
  actions: [
    {
      kind: 'debuff',
      name: 'Pit Dread',
      condition: 'frightened',
      saveDC: 19,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Barbed Spear',
      attackBonus: 13,
      damage: '3d10+21',
      damageType: 'piercing',
      reach: 10,
      telegraph: {
        chargeText:
          'The devil stretches its wings for the first time in centuries and takes off. It dives next turn.',
      },
    },
  ],
  flavorText:
    "A devil posted to guard an empty chair in case somebody sits in it. It has been bored for centuries, and you're its first visitor.",
});
