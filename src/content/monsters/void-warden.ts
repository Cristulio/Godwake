import { MonsterSchema, type Monster } from '../../schemas/monster';

export const VOID_WARDEN: Monster = MonsterSchema.parse({
  id: 'void-warden',
  name: 'Void-Warden',
  cr: '13',
  size: 'large',
  creatureType: 'aberration (the cycle\'s hollow)',
  ac: 18,
  maxHp: 178,
  speed: 30,
  abilityScores: { str: 17, dex: 16, con: 18, int: 16, wis: 19, cha: 14 },
  passivePerception: 16,
  resistances: ['cold', 'necrotic', 'psychic'],
  actions: [
    {
      kind: 'debuff',
      name: 'Lights Out',
      condition: 'blinded',
      saveDC: 18,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'sustain',
      name: 'Drink the Dark',
      target: 'self',
      heal: '3d8',
      wardTempHp: 24,
      cooldownRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Erasing Touch',
      attackBonus: 12,
      damage: '2d10+6',
      damageType: 'psychic',
      reach: 10,
      lifeDrain: 0.25,
    },
  ],
  flavorText:
    'A guard from the dark between one life and the next. It takes your sight first, then a bit of the rest with every touch.',
});
