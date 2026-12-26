import { MonsterSchema, type Monster } from '../../schemas/monster';

export const COWLED_WARDPRIEST: Monster = MonsterSchema.parse({
  id: 'cowled-wardpriest',
  name: 'Veiled Wardpriest',
  cr: '3',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 15,
  maxHp: 52,
  speed: 30,
  abilityScores: { str: 9, dex: 13, con: 13, int: 16, wis: 14, cha: 12 },
  passivePerception: 12,
  resistances: ['psychic'],
  actions: [
    {
      kind: 'sustain',
      name: 'Shield an Ally',
      target: 'ally',
      wardTempHp: 10,
      cooldownRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Mind Lance',
      attackBonus: 7,
      damage: '2d6+5',
      damageType: 'psychic',
      range: [60, 120],
    },
  ],
  flavorText:
    "She shields her colleagues and nobody else. Take her down first or you'll spend the night hitting magic.",
});
