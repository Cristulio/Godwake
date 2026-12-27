import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DROW_WARRIOR: Monster = MonsterSchema.parse({
  id: 'drow-warrior',
  name: 'Drow Warrior',
  cr: '3',
  size: 'medium',
  creatureType: 'humanoid (elf)',
  ac: 17,
  maxHp: 62,
  speed: 30,
  abilityScores: { str: 12, dex: 18, con: 12, int: 11, wis: 11, cha: 12 },
  passivePerception: 12,
  actions: [
    {
      kind: 'attack',
      name: 'Mithral Scimitar',
      attackBonus: 8,
      damage: '2d8+5',
      damageType: 'slashing',
      reach: 5,
    },
  ],
  resistances: ['poison'],
  flavorText:
    'Every noble house of Zhal Vasha dresses its guards the same, down to the scimitar. Only the trim changes, usually after a murder.',
});
