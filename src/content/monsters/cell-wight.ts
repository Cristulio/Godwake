import { MonsterSchema, type Monster } from '../../schemas/monster';

export const CELL_WIGHT: Monster = MonsterSchema.parse({
  id: 'cell-wight',
  name: 'Cell Wight',
  cr: '2',
  size: 'medium',
  creatureType: 'undead',
  ac: 13,
  maxHp: 42,
  speed: 30,
  abilityScores: { str: 15, dex: 11, con: 14, int: 8, wis: 11, cha: 12 },
  passivePerception: 10,
  resistances: ['necrotic'],
  immunities: ['poison'],
  actions: [
    {
      kind: 'attack',
      name: 'Iron Claw',
      attackBonus: 6,
      damage: '2d6+3',
      damageType: 'slashing',
      reach: 5,
    },
    {
      kind: 'debuff',
      name: 'Withering Grip',
      condition: 'weakened',
      saveDC: 12,
      saveAbility: 'con',
      durationRounds: 3,
      amount: 3,
    },
  ],
  flavorText:
    'He died chained in this corridor and still walks it. The shackle has grown into his wrist, and his grip leaves your arms weak.',
});
