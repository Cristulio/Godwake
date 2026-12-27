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
      name: 'Two-Handed Chop',
      attackBonus: 12,
      damage: '3d12+18',
      damageType: 'slashing',
      reach: 5,
      telegraph: {
        chargeText: 'The marauder spits on his hands and lifts the axe. It comes down next turn.',
      },
    },
  ],
  flavorText:
    'Hargan-Vor promised his mercenaries first pick of the city. This one has already picked your boots.',
});
