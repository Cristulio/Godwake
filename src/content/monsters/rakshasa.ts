import { MonsterSchema, type Monster } from '../../schemas/monster';

export const RAKSHASA: Monster = MonsterSchema.parse({
  id: 'rakshasa',
  name: 'Rakshasa',
  cr: '13',
  size: 'medium',
  creatureType: 'fiend',
  ac: 20,
  maxHp: 212,
  speed: 40,
  abilityScores: { str: 16, dex: 19, con: 18, int: 18, wis: 17, cha: 21 },
  passivePerception: 15,
  resistances: ['psychic', 'force', 'fire'],
  vulnerabilities: ['radiant'],
  actions: [
    {
      kind: 'multiattack',
      name: 'Backward Claws',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Cursed Claw',
      attackBonus: 14,
      damage: '2d10+8',
      damageType: 'slashing',
      reach: 5,
      lifeDrain: 0.34,
    },
    {
      kind: 'debuff',
      name: 'Burning Vision',
      condition: 'frightened',
      saveDC: 19,
      saveAbility: 'wis',
      durationRounds: 2,
    },
  ],
  flavorText:
    "A tiger-headed fiend in a dead nobleman's robe. Its hands are on backwards, and every scratch feeds it.",
});
