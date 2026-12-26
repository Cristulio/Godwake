import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SHADOW: Monster = MonsterSchema.parse({
  id: 'shadow',
  name: 'Shadow',
  cr: '1/2',
  size: 'medium',
  creatureType: 'undead',
  ac: 14,
  maxHp: 34,
  speed: 40,
  abilityScores: { str: 6, dex: 14, con: 13, int: 6, wis: 10, cha: 8 },
  passivePerception: 10,
  actions: [
    {
      kind: 'debuff',
      name: 'Strength Drain',
      condition: 'weakened',
      saveDC: 12,
      saveAbility: 'con',
      durationRounds: 2,
      amount: 3,
    },
    {
      kind: 'attack',
      name: 'Grave Touch',
      attackBonus: 6,
      damage: '2d6+4',
      damageType: 'necrotic',
      reach: 5,
    },
  ],
  resistances: ['acid', 'cold', 'fire', 'lightning', 'thunder', 'bludgeoning', 'piercing', 'slashing'],
  immunities: ['necrotic', 'poison'],
  vulnerabilities: ['radiant'],
  flavorText:
    'A shadow with nobody standing in front of it. Its touch saps your strength, and your blows land softer.',
});
