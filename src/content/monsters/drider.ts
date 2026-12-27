import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DRIDER: Monster = MonsterSchema.parse({
  id: 'drider',
  name: 'Drider',
  cr: '4',
  size: 'large',
  creatureType: 'monstrosity',
  ac: 16,
  maxHp: 80,
  speed: 30,
  abilityScores: { str: 16, dex: 14, con: 14, int: 13, wis: 14, cha: 9 },
  passivePerception: 14,
  actions: [
    {
      kind: 'paralyze',
      name: 'Binding Web',
      saveDC: 13,
      saveAbility: 'str',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Spear Drop',
      attackBonus: 8,
      damage: '3d8+13',
      damageType: 'piercing',
      reach: 5,
      telegraph: {
        chargeText:
          'The drider climbs into the dark with her spear pointing down. She drops on you next turn.',
      },
    },
  ],
  resistances: ['poison'],
  flavorText:
    'Priestesses who fail Arachne get eight legs and a life in the rafters. This one opens with a web that pins you in place.',
});
