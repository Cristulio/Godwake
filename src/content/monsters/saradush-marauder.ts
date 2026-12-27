import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SARADUSH_MARAUDER: Monster = MonsterSchema.parse({
  id: 'saradush-marauder',
  name: 'Karthen Marauder',
  cr: '10',
  size: 'medium',
  creatureType: 'humanoid (mercenary)',
  ac: 19,
  maxHp: 156,
  speed: 30,
  abilityScores: { str: 18, dex: 13, con: 16, int: 9, wis: 11, cha: 10 },
  passivePerception: 11,
  actions: [
    {
      kind: 'attack',
      name: 'Greataxe',
      attackBonus: 12,
      damage: '2d12+6',
      damageType: 'slashing',
      reach: 5,
    },
  ],
  flavorText:
    'Hargan-Vor promised his mercenaries first pick of the city. This one has already picked your boots.',
});
