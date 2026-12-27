import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SLAYER_SHADE: Monster = MonsterSchema.parse({
  id: 'slayer-shade',
  name: 'Slayer-Shade',
  cr: '10',
  size: 'medium',
  creatureType: 'fiend (slain-god echo)',
  ac: 18,
  maxHp: 164,
  speed: 40,
  abilityScores: { str: 19, dex: 18, con: 17, int: 9, wis: 11, cha: 13 },
  passivePerception: 13,
  resistances: ['necrotic', 'cold'],
  actions: [
    {
      kind: 'attack',
      name: "Slayer's Claw",
      attackBonus: 12,
      damage: '3d10+19',
      damageType: 'necrotic',
      reach: 5,
      lifeDrain: 0.5,
      telegraph: {
        chargeText: 'The shade slips into your own shadow and waits. It comes out next turn.',
      },
    },
  ],
  flavorText:
    'The murderer in your blood, let out for a while. Every cut it makes in you heals it.',
});
