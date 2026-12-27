import { MonsterSchema, type Monster } from '../../schemas/monster';

export const MASQUERADE_WARDEN: Monster = MonsterSchema.parse({
  id: 'masquerade-warden',
  name: 'Masquerade-Warden',
  cr: '10',
  size: 'medium',
  creatureType: 'undead',
  ac: 18,
  maxHp: 124,
  speed: 30,
  abilityScores: { str: 13, dex: 17, con: 16, int: 16, wis: 17, cha: 18 },
  passivePerception: 15,
  resistances: ['psychic', 'radiant'],
  actions: [
    {
      kind: 'debuff',
      name: 'Confetti',
      condition: 'blinded',
      saveDC: 18,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: "Master's Staff",
      attackBonus: 12,
      damage: '2d12+7',
      damageType: 'psychic',
      reach: 10,
    },
  ],
  flavorText:
    "The master of ceremonies. The ball ended centuries ago, and he'll throw confetti in your eyes before he admits it.",
});
