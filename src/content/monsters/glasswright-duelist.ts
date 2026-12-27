import { MonsterSchema, type Monster } from '../../schemas/monster';

export const GLASSWRIGHT_DUELIST: Monster = MonsterSchema.parse({
  id: 'glasswright-duelist',
  name: 'Glasswright-Duelist',
  cr: '9',
  size: 'medium',
  creatureType: 'undead',
  ac: 18,
  maxHp: 110,
  speed: 30,
  abilityScores: { str: 15, dex: 19, con: 15, int: 14, wis: 13, cha: 16 },
  passivePerception: 13,
  resistances: ['psychic', 'force'],
  actions: [
    {
      kind: 'summon',
      name: 'Call a Second',
      summonDefId: 'mirror-double',
      count: 1,
      maxActive: 1,
      cooldownRounds: 3,
    },
    {
      kind: 'attack',
      name: 'Glass Rapier',
      attackBonus: 12,
      damage: '2d10+8',
      damageType: 'piercing',
      reach: 5,
    },
  ],
  flavorText:
    "The court's fencing master never duels without a second. He pulls one out of the mirror, and it has your face.",
});
