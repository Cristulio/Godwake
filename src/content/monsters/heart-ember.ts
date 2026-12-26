import { MonsterSchema, type Monster } from '../../schemas/monster';

// Hargan-Vor's ward (see yaga-shura.ts). Meant to cost one or two turns to put out, so it has health and hardly any bite.
export const HEART_EMBER: Monster = MonsterSchema.parse({
  id: 'heart-ember',
  name: 'Heart-Ember',
  cr: '4',
  size: 'small',
  creatureType: 'elemental (fragment)',
  ac: 14,
  maxHp: 95,
  speed: 0,
  abilityScores: { str: 5, dex: 14, con: 20, int: 3, wis: 10, cha: 16 },
  passivePerception: 8,
  resistances: ['bludgeoning', 'piercing', 'slashing'],
  immunities: ['fire', 'poison'],
  actions: [
    {
      kind: 'attack',
      name: 'Hot Pulse',
      attackBonus: 6,
      damage: '1d8',
      damageType: 'fire',
      reach: 5,
    },
  ],
  flavorText:
    "Hargan-Vor's heart, still beating and still on fire. Until you put it out, you can barely hurt him.",
});
