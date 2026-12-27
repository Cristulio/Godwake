import { MonsterSchema, type Monster } from '../../schemas/monster';

export const PYRE_CHAPLAIN: Monster = MonsterSchema.parse({
  id: 'pyre-chaplain',
  name: 'Pyre-Chaplain',
  cr: '9',
  size: 'medium',
  creatureType: 'undead',
  ac: 18,
  maxHp: 110,
  speed: 30,
  abilityScores: { str: 12, dex: 13, con: 16, int: 13, wis: 18, cha: 16 },
  passivePerception: 14,
  resistances: ['fire', 'radiant'],
  actions: [
    {
      kind: 'sustain',
      name: 'Rekindle',
      target: 'ally',
      heal: '3d6',
      wardTempHp: 18,
      cooldownRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Hot Censer',
      attackBonus: 10,
      damage: '2d8+6',
      damageType: 'fire',
      reach: 5,
    },
  ],
  flavorText:
    "He used to burn the army's dead with full honors. Now he lights them again and sends them back to the line.",
});
