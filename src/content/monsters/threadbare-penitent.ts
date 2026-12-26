import { MonsterSchema, type Monster } from '../../schemas/monster';

export const THREADBARE_PENITENT: Monster = MonsterSchema.parse({
  id: 'threadbare-penitent',
  name: 'Threadbare Penitent',
  cr: '6',
  size: 'medium',
  creatureType: 'undead',
  ac: 16,
  maxHp: 84,
  speed: 30,
  abilityScores: { str: 17, dex: 12, con: 16, int: 6, wis: 9, cha: 5 },
  passivePerception: 9,
  resistances: ['necrotic'],
  actions: [
    {
      kind: 'multiattack',
      name: 'Penance',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Worn Hands',
      attackBonus: 8,
      damage: '1d10+4',
      damageType: 'necrotic',
      reach: 5,
    },
  ],
  flavorText:
    'A soul so worn by rebirth that it has no name or face left. It strikes twice a turn, mostly out of habit.',
});
