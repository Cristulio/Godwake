import { MonsterSchema, type Monster } from '../../schemas/monster';

export const GRAVESMOKE_REVENANT: Monster = MonsterSchema.parse({
  id: 'gravesmoke-revenant',
  name: 'Gravesmoke Revenant',
  cr: '9',
  size: 'medium',
  creatureType: 'undead',
  ac: 17,
  maxHp: 114,
  speed: 30,
  abilityScores: { str: 17, dex: 16, con: 16, int: 10, wis: 12, cha: 14 },
  passivePerception: 12,
  resistances: ['necrotic', 'cold', 'fire'],
  actions: [
    {
      kind: 'attack',
      name: 'Smother',
      attackBonus: 11,
      damage: '3d10+19',
      damageType: 'necrotic',
      reach: 5,
      lifeDrain: 0.5,
      telegraph: {
        chargeText: "The smoke spreads out until it's all around you. It closes in next turn.",
      },
    },
  ],
  flavorText:
    'A soldier who choked on the smoke and became it. It slides down your throat and heals on the breath it steals.',
});
