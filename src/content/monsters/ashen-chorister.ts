import { MonsterSchema, type Monster } from '../../schemas/monster';

export const ASHEN_CHORISTER: Monster = MonsterSchema.parse({
  id: 'ashen-chorister',
  name: 'Ashen Chorister',
  cr: '4',
  size: 'medium',
  creatureType: 'celestial',
  ac: 14,
  maxHp: 54,
  speed: 30,
  abilityScores: { str: 11, dex: 14, con: 14, int: 12, wis: 16, cha: 17 },
  passivePerception: 13,
  resistances: ['radiant'],
  actions: [
    {
      kind: 'debuff',
      name: 'Waking Hymn',
      condition: 'frightened',
      saveDC: 14,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Hymn Fire',
      attackBonus: 8,
      damage: '3d8+10',
      damageType: 'radiant',
      range: [40, 80],
      telegraph: {
        chargeText:
          'The angel breathes in for the last verse, and its throat glows. It sings next turn.',
      },
    },
  ],
  flavorText:
    "A burned angel still singing the morning hymn. It's lovely until you catch the words, and then your hands shake.",
});
