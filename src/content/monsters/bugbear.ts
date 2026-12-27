import { MonsterSchema, type Monster } from '../../schemas/monster';

export const BUGBEAR: Monster = MonsterSchema.parse({
  id: 'bugbear',
  name: 'Bugbear Brute',
  cr: '1',
  size: 'medium',
  creatureType: 'humanoid (goblinoid)',
  ac: 14,
  maxHp: 32,
  speed: 30,
  abilityScores: { str: 15, dex: 12, con: 13, int: 8, wis: 11, cha: 9 },
  passivePerception: 10,
  actions: [
    {
      kind: 'attack',
      name: 'Big Swing',
      attackBonus: 5,
      damage: '3d6+9',
      damageType: 'piercing',
      reach: 5,
      telegraph: {
        chargeText: 'The bugbear pulls the club back as far as it goes. It lands next turn.',
      },
    },
  ],
  flavorText:
    "A wall of fur with a spiked club. The duergar put him in charge of the cells because he never asks what's in them.",
});
