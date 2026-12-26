import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SPIDER_BROODMOTHER: Monster = MonsterSchema.parse({
  id: 'spider-broodmother',
  name: 'Spider Broodmother',
  cr: '5',
  size: 'large',
  creatureType: 'monstrosity',
  ac: 15,
  maxHp: 92,
  speed: 40,
  abilityScores: { str: 16, dex: 15, con: 16, int: 4, wis: 12, cha: 6 },
  passivePerception: 11,
  resistances: ['poison'],
  actions: [
    {
      kind: 'attack',
      name: 'Venom Bite',
      attackBonus: 8,
      damage: '2d8+5',
      damageType: 'poison',
      reach: 5,
    },
    {
      kind: 'summon',
      name: 'Spill the Brood',
      summonDefId: 'driderling',
      count: 2,
      maxActive: 4,
      cooldownRounds: 2,
    },
  ],
  flavorText:
    'The temple keeps her to breed driderlings, two at a time. Kill her quickly or the room fills up.',
});
