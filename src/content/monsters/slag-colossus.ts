import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SLAG_COLOSSUS: Monster = MonsterSchema.parse({
  id: 'slag-colossus',
  name: 'Slag-Colossus',
  cr: '10',
  size: 'large',
  creatureType: 'construct',
  ac: 19,
  maxHp: 152,
  speed: 25,
  abilityScores: { str: 21, dex: 8, con: 20, int: 5, wis: 11, cha: 8 },
  passivePerception: 11,
  resistances: ['fire', 'bludgeoning', 'poison'],
  actions: [
    {
      kind: 'summon',
      name: 'Pull One Loose',
      summonDefId: 'ember-conscript',
      count: 1,
      maxActive: 1,
      minRound: 3,
      cooldownRounds: 6,
    },
    {
      kind: 'attack',
      name: 'Siege Fist',
      attackBonus: 11,
      damage: '1d10+7',
      damageType: 'bludgeoning',
      reach: 10,
    },
  ],
  flavorText:
    'A hundred soldiers melted into one. Give it time and it pulls one of them loose to fight you.',
});
