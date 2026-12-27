import { MonsterSchema, type Monster } from '../../schemas/monster';

export const BANDIT_CAPTAIN: Monster = MonsterSchema.parse({
  id: 'bandit-captain',
  name: 'Bandit Captain',
  cr: '2',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 16,
  maxHp: 48,
  speed: 30,
  abilityScores: { str: 12, dex: 16, con: 12, int: 11, wis: 11, cha: 14 },
  passivePerception: 12,
  actions: [
    {
      kind: 'attack',
      name: 'Long Lunge',
      attackBonus: 6,
      damage: '3d8+12',
      damageType: 'piercing',
      reach: 5,
      telegraph: {
        chargeText: 'The captain salutes you and draws his arm back. He lunges next turn.',
      },
    },
  ],
  flavorText:
    'He robs travelers on the road and tips well at the tavern. His rapier gets better care than his crew.',
});
