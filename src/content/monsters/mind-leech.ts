import { MonsterSchema, type Monster } from '../../schemas/monster';

export const MIND_LEECH: Monster = MonsterSchema.parse({
  id: 'mind-leech',
  name: 'Mind Leech',
  cr: '3',
  size: 'small',
  creatureType: 'aberration',
  ac: 16,
  maxHp: 56,
  speed: 30,
  abilityScores: { str: 7, dex: 16, con: 13, int: 11, wis: 12, cha: 10 },
  passivePerception: 11,
  resistances: ['psychic'],
  actions: [
    {
      kind: 'attack',
      name: 'Eat Thoughts',
      attackBonus: 7,
      damage: '2d8+5',
      damageType: 'psychic',
      reach: 5,
      lifeDrain: 0.5,
    },
  ],
  flavorText:
    'A floating lump of brain with a mouth underneath. It eats thoughts, and every bite heals it.',
});
