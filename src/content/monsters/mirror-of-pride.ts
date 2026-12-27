import { MonsterSchema, type Monster } from '../../schemas/monster';

export const MIRROR_OF_PRIDE: Monster = MonsterSchema.parse({
  id: 'mirror-of-pride',
  name: 'Mirror of Pride',
  cr: '12',
  size: 'large',
  creatureType: 'fiend (sin-manifestation)',
  ac: 20,
  maxHp: 212,
  speed: 20,
  abilityScores: { str: 16, dex: 17, con: 18, int: 16, wis: 15, cha: 20 },
  passivePerception: 14,
  resistances: ['psychic', 'force', 'necrotic'],
  actions: [
    {
      kind: 'summon',
      name: 'Your Worst Side',
      summonDefId: 'slayer-shade',
      count: 1,
      maxActive: 2,
      cooldownRounds: 3,
    },
    {
      kind: 'attack',
      name: 'Mirror Shard',
      attackBonus: 14,
      damage: '2d10+8',
      damageType: 'force',
      reach: 10,
    },
  ],
  flavorText:
    "The trial of Pride. It shows you as you'd like to be, and then your worst side climbs out to fight you.",
});
