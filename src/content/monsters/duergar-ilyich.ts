import { MonsterSchema, type Monster } from '../../schemas/monster';

export const ILYICH: Monster = MonsterSchema.parse({
  id: 'duergar-ilyich',
  name: 'Karzok the Duergar',
  cr: '2',
  size: 'medium',
  creatureType: 'humanoid (dwarf, duergar)',
  ac: 15,
  maxHp: 32,
  speed: 25,
  abilityScores: { str: 15, dex: 11, con: 14, int: 11, wis: 10, cha: 9 },
  passivePerception: 10,
  actions: [
    {
      kind: 'attack',
      name: 'War Hammer',
      attackBonus: 5,
      damage: '1d10+3',
      damageType: 'bludgeoning',
      reach: 5,
    },
  ],
  resistances: ['poison'],
  phases: [
    {
      atHpPctBelow: 50,
      name: 'Stone Fury',
      enterText:
        'Karzok wipes the blood off his beard. "Good. Now I\'m awake." He drops his guard and lifts the hammer.',
      replaceActions: true,
      addActions: [
        {
          kind: 'attack',
          name: 'Overhead Smash',
          attackBonus: 5,
          damage: '2d8+3',
          damageType: 'bludgeoning',
          reach: 5,
          telegraph: {
            chargeText:
              'Karzok raises the hammer over his head with both hands. It lands next turn.',
          },
        },
      ],
      bonusDamage: 2,
      acDelta: -2,
      transform: true,
    },
  ],
  flavorText:
    'Karzok breaks prisoners for the mage and charges by the head. Below half health he drops his guard and swings the hammer overhead, slow enough to see coming.',
});
