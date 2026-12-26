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
      name: 'Long Spear',
      attackBonus: 8,
      damage: '2d8+5',
      damageType: 'piercing',
      reach: 5,
    },
  ],
  resistances: ['poison'],
  flavorText:
    'Priestesses who fail Arachne get eight legs and a life in the rafters. This one opens with a web that pins you in place.',
});
