import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DEATHLESS_PENITENT: Monster = MonsterSchema.parse({
  id: 'deathless-penitent',
  name: 'Deathless Penitent',
  cr: '5',
  size: 'medium',
  creatureType: 'undead',
  ac: 15,
  maxHp: 62,
  speed: 30,
  abilityScores: { str: 16, dex: 12, con: 17, int: 7, wis: 14, cha: 8 },
  passivePerception: 12,
  resistances: ['necrotic'],
  vulnerabilities: ['force'],
  actions: [
    {
      kind: 'attack',
      name: "Penitent's Flail",
      attackBonus: 8,
      damage: '3d8+13',
      damageType: 'necrotic',
      reach: 5,
      telegraph: {
        chargeText:
          'The penitent whirls the flail faster and faster, and thanks you in advance. It lands next turn.',
      },
    },
    {
      kind: 'sustain',
      name: 'Reknit',
      target: 'self',
      heal: '2d6',
      cooldownRounds: 2,
    },
  ],
  flavorText:
    'Pilgrims have killed it hundreds of times, and it thanks them every time. Below half health its wounds start to close.',
});
