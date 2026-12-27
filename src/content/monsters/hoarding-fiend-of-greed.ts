import { MonsterSchema, type Monster } from '../../schemas/monster';

export const HOARDING_FIEND_OF_GREED: Monster = MonsterSchema.parse({
  id: 'hoarding-fiend-of-greed',
  name: 'Hoarding Fiend of Greed',
  cr: '12',
  size: 'large',
  creatureType: 'fiend (sin-manifestation)',
  ac: 20,
  maxHp: 230,
  speed: 25,
  abilityScores: { str: 19, dex: 12, con: 20, int: 13, wis: 14, cha: 17 },
  passivePerception: 12,
  resistances: ['fire', 'acid', 'bludgeoning'],
  actions: [
    {
      kind: 'sustain',
      name: 'Clutch the Gold',
      target: 'self',
      wardTempHp: 24,
      cooldownRounds: 3,
    },
    {
      kind: 'attack',
      name: 'Golden Fist',
      attackBonus: 14,
      damage: '3d12+22',
      damageType: 'bludgeoning',
      reach: 10,
      telegraph: {
        chargeText:
          'The fiend closes its fist around all the coins it can hold. It swings next turn.',
      },
    },
  ],
  flavorText:
    'The trial of Greed, wearing everything anyone ever tried to grab here. Below half health it pulls the gold around itself like armor.',
});
