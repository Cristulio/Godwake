import { MonsterSchema, type Monster } from '../../schemas/monster';

// The hold is only tried in round 1, so its DC sits a notch high.
export const GALLOWS_WIGHT: Monster = MonsterSchema.parse({
  id: 'gallows-wight',
  name: 'Gallows Wight',
  cr: '2',
  size: 'medium',
  creatureType: 'undead',
  ac: 13,
  maxHp: 44,
  speed: 30,
  abilityScores: { str: 15, dex: 12, con: 14, int: 9, wis: 12, cha: 11 },
  passivePerception: 11,
  actions: [
    {
      kind: 'paralyze',
      name: 'Grave Grip',
      saveDC: 14,
      saveAbility: 'con',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Strangling Rope',
      attackBonus: 5,
      damage: '1d10+4',
      damageType: 'necrotic',
      reach: 5,
    },
  ],
  resistances: ['necrotic'],
  immunities: ['poison'],
  flavorText:
    'They hanged him here and he kept the rope. He opens with two cold hands around your throat, and your legs stop working.',
});
