import { MonsterSchema, type Monster } from '../../schemas/monster';

export const CYCLE_REVENANT: Monster = MonsterSchema.parse({
  id: 'cycle-revenant',
  name: 'Cycle-Revenant',
  cr: '6',
  size: 'medium',
  creatureType: 'undead',
  ac: 16,
  maxHp: 90,
  speed: 30,
  abilityScores: { str: 16, dex: 14, con: 15, int: 10, wis: 11, cha: 13 },
  passivePerception: 11,
  resistances: ['necrotic', 'cold'],
  actions: [
    {
      kind: 'attack',
      name: 'Cold Grasp',
      attackBonus: 8,
      damage: '3d6+11',
      damageType: 'necrotic',
      reach: 5,
      lifeDrain: 0.5,
      telegraph: {
        chargeText:
          'The revenant holds out its hand, and your breath turns to frost. It grabs you next turn.',
      },
    },
  ],
  flavorText:
    'One of your own past lives, sent by the Loom to bring you back. It heals on the warmth it takes from you.',
});
