import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DROWNED_MNEMONIC: Monster = MonsterSchema.parse({
  id: 'drowned-mnemonic',
  name: 'Drowned Mnemonic',
  cr: '9',
  size: 'medium',
  creatureType: 'aberration',
  ac: 18,
  maxHp: 120,
  speed: 30,
  abilityScores: { str: 11, dex: 16, con: 16, int: 19, wis: 18, cha: 16 },
  passivePerception: 16,
  resistances: ['psychic', 'cold'],
  actions: [
    {
      kind: 'paralyze',
      name: 'Total Recall',
      saveDC: 18,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Margin Note',
      attackBonus: 10,
      damage: '2d10+6',
      damageType: 'psychic',
      reach: 5,
    },
  ],
  flavorText:
    "The Archive took a dead man's memories and shelved them. It opens by playing you a few, and you forget to move.",
});
