import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DEVOURER_OF_SELFISHNESS: Monster = MonsterSchema.parse({
  id: 'devourer-of-selfishness',
  name: 'Devourer of Selfishness',
  cr: '14',
  size: 'huge',
  creatureType: 'fiend (sin-manifestation)',
  ac: 21,
  maxHp: 296,
  speed: 30,
  abilityScores: { str: 21, dex: 14, con: 21, int: 15, wis: 16, cha: 18 },
  passivePerception: 14,
  resistances: ['necrotic', 'cold', 'psychic', 'poison'],
  actions: [
    {
      kind: 'paralyze',
      name: 'Mine',
      saveDC: 21,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Devour',
      attackBonus: 15,
      damage: '2d12+9',
      damageType: 'necrotic',
      reach: 10,
      lifeDrain: 0.5,
    },
    {
      kind: 'debuff',
      name: 'Take Your Share',
      condition: 'weakened',
      saveDC: 21,
      saveAbility: 'con',
      durationRounds: 2,
      amount: 4,
    },
  ],
  flavorText:
    "The trial of Selfishness, and it's mostly mouth. First it holds you still, then it eats, and what it eats heals it.",
});
