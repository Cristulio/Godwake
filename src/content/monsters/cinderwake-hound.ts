import { MonsterSchema, type Monster } from '../../schemas/monster';

export const CINDERWAKE_HOUND: Monster = MonsterSchema.parse({
  id: 'cinderwake-hound',
  name: 'Cinderwake Hound',
  cr: '7',
  size: 'medium',
  creatureType: 'elemental',
  ac: 16,
  maxHp: 80,
  speed: 40,
  abilityScores: { str: 16, dex: 18, con: 15, int: 3, wis: 12, cha: 6 },
  passivePerception: 14,
  resistances: ['fire'],
  actions: [
    {
      kind: 'attack',
      name: 'Burning Lunge',
      attackBonus: 11,
      damage: '3d10+19',
      damageType: 'fire',
      reach: 5,
      telegraph: {
        chargeText: 'The hound circles behind you, and its coals flare up. It lunges next turn.',
      },
    },
  ],
  flavorText:
    "An army dog still circling a column that burned years ago. It herds stragglers back into line, and it thinks you're one.",
});
