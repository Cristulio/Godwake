import { MonsterSchema, type Monster } from '../../schemas/monster';

export const WARDEN_LICTOR: Monster = MonsterSchema.parse({
  id: 'warden-lictor',
  name: 'Warden Lictor',
  cr: '4',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 18,
  maxHp: 72,
  speed: 30,
  abilityScores: { str: 11, dex: 14, con: 14, int: 16, wis: 15, cha: 13 },
  passivePerception: 13,
  actions: [
    {
      kind: 'debuff',
      name: 'Weakening Brand',
      condition: 'weakened',
      saveDC: 13,
      saveAbility: 'con',
      durationRounds: 2,
      amount: 3,
    },
    {
      kind: 'attack',
      name: 'Dispelling Bolt',
      attackBonus: 7,
      damage: '2d8+5',
      damageType: 'force',
      range: [60, 120],
    },
  ],
  resistances: ['psychic'],
  flavorText:
    "She carries the Veiled Court's warrants into the cells. Her brand leaves you weaker. She calls that part paperwork.",
});
