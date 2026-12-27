import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SPINED_ABISHAI: Monster = MonsterSchema.parse({
  id: 'spined-abishai',
  name: 'Spined Pitscale',
  cr: '10',
  size: 'medium',
  creatureType: 'fiend (devil)',
  ac: 19,
  maxHp: 160,
  speed: 30,
  abilityScores: { str: 17, dex: 16, con: 18, int: 11, wis: 13, cha: 14 },
  passivePerception: 12,
  resistances: ['poison'],
  immunities: ['fire'],
  actions: [
    {
      kind: 'attack',
      name: 'Barbed Spine',
      attackBonus: 12,
      damage: '2d8+8',
      damageType: 'piercing',
      reach: 5,
    },
    {
      kind: 'debuff',
      name: 'Pit Venom',
      condition: 'poisoned',
      saveDC: 19,
      saveAbility: 'con',
      durationRounds: 2,
    },
  ],
  flavorText:
    'A small green devil covered in poisoned barbs. It collects them from its victims afterwards, because they take ages to grow.',
});
