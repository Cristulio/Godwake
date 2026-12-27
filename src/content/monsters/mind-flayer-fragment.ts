import { MonsterSchema, type Monster } from '../../schemas/monster';

export const MIND_FLAYER_FRAGMENT: Monster = MonsterSchema.parse({
  id: 'mind-flayer-fragment',
  name: 'Mindrender Fragment',
  cr: '5',
  size: 'medium',
  creatureType: 'aberration',
  ac: 14,
  maxHp: 72,
  speed: 30,
  abilityScores: { str: 11, dex: 12, con: 12, int: 18, wis: 16, cha: 14 },
  passivePerception: 15,
  actions: [
    {
      kind: 'paralyze',
      name: 'Mind Blast',
      saveDC: 14,
      saveAbility: 'int',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Tentacles',
      attackBonus: 8,
      damage: '2d8+5',
      damageType: 'psychic',
      reach: 5,
    },
  ],
  resistances: ['psychic'],
  flavorText:
    'A young mindrender its hive threw out. It opens with a blast to the mind that freezes you, then comes close enough to feed.',
});
