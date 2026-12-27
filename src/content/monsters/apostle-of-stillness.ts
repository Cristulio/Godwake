import { MonsterSchema, type Monster } from '../../schemas/monster';

export const APOSTLE_OF_STILLNESS: Monster = MonsterSchema.parse({
  id: 'apostle-of-stillness',
  name: 'Apostle of Stillness',
  cr: '6',
  size: 'medium',
  creatureType: 'celestial',
  ac: 16,
  maxHp: 82,
  speed: 30,
  abilityScores: { str: 14, dex: 14, con: 16, int: 13, wis: 18, cha: 18 },
  passivePerception: 14,
  resistances: ['radiant', 'psychic'],
  actions: [
    {
      kind: 'paralyze',
      name: 'Hush',
      saveDC: 15,
      saveAbility: 'wis',
      durationRounds: 3,
    },
    {
      kind: 'attack',
      name: 'Radiant Judgment',
      attackBonus: 9,
      damage: '2d8+5',
      damageType: 'radiant',
      reach: 5,
    },
  ],
  flavorText:
    "It holds a finger to its lips and whole choirs go quiet. It opens by doing the same to you, and you can't move.",
});
