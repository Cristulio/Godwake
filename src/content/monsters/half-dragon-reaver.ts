import { MonsterSchema, type Monster } from '../../schemas/monster';

export const HALF_DRAGON_REAVER: Monster = MonsterSchema.parse({
  id: 'half-dragon-reaver',
  name: 'Half-Dragon Reaver',
  cr: '13',
  size: 'medium',
  creatureType: 'humanoid (half-dragon)',
  ac: 20,
  maxHp: 210,
  speed: 30,
  abilityScores: { str: 20, dex: 13, con: 17, int: 11, wis: 12, cha: 13 },
  passivePerception: 12,
  resistances: ['lightning'],
  actions: [
    {
      kind: 'attack',
      name: 'Crackling Sword',
      attackBonus: 14,
      damage: '2d12+8',
      damageType: 'slashing',
      reach: 5,
    },
    {
      kind: 'multiattack',
      name: 'Double Swing',
      attacks: 2,
    },
    {
      kind: 'debuff',
      name: 'Numbing Shock',
      condition: 'weakened',
      saveDC: 18,
      saveAbility: 'con',
      durationRounds: 2,
      amount: 4,
    },
  ],
  flavorText:
    "Korvazel's son, raised to guard the heart of the lair. His first shock numbs your arms, then he swings twice a turn.",
});
