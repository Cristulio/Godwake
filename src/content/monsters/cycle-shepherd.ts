import { MonsterSchema, type Monster } from '../../schemas/monster';

export const CYCLE_SHEPHERD: Monster = MonsterSchema.parse({
  id: 'cycle-shepherd',
  name: 'Cycle-Shepherd',
  cr: '5',
  size: 'medium',
  creatureType: 'celestial',
  ac: 14,
  maxHp: 68,
  speed: 30,
  abilityScores: { str: 12, dex: 14, con: 15, int: 15, wis: 18, cha: 14 },
  passivePerception: 14,
  resistances: ['necrotic', 'radiant'],
  actions: [
    {
      kind: 'summon',
      name: 'Raise a Husk',
      summonDefId: 'reborn-husk',
      count: 1,
      maxActive: 2,
      cooldownRounds: 3,
    },
    {
      kind: 'attack',
      name: 'Soul Hook',
      attackBonus: 8,
      damage: '2d8+5',
      damageType: 'necrotic',
      reach: 10,
    },
  ],
  flavorText:
    'It walks the dead back to the gate, whether or not they were done. It will call up husk after husk until you stop it.',
});
