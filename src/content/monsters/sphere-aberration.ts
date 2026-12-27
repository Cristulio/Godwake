import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SPHERE_ABERRATION: Monster = MonsterSchema.parse({
  id: 'sphere-aberration',
  name: 'Reknitting Horror',
  cr: '4',
  size: 'medium',
  creatureType: 'aberration',
  ac: 15,
  maxHp: 76,
  speed: 20,
  abilityScores: { str: 17, dex: 9, con: 16, int: 4, wis: 10, cha: 6 },
  passivePerception: 10,
  vulnerabilities: ['fire'],
  resistances: ['necrotic'],
  actions: [
    {
      kind: 'attack',
      name: 'Lashing Limb',
      attackBonus: 8,
      damage: '2d8+5',
      damageType: 'bludgeoning',
      reach: 10,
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
    'A hill of old flesh with too many eyes. Below half health it starts knitting itself shut, so save your best hits for the end.',
});
