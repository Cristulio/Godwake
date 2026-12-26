import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SULDANESSELLAR_BLADESINGER: Monster = MonsterSchema.parse({
  id: 'suldanessellar-bladesinger',
  name: 'Corrupted Bladesinger',
  cr: '10',
  size: 'medium',
  creatureType: 'humanoid (elf)',
  ac: 19,
  maxHp: 142,
  speed: 35,
  abilityScores: { str: 14, dex: 20, con: 15, int: 17, wis: 13, cha: 14 },
  passivePerception: 14,
  resistances: ['psychic'],
  actions: [
    {
      kind: 'multiattack',
      name: 'Sour Bladesong',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Singing Sword',
      attackBonus: 12,
      damage: '2d8+7',
      damageType: 'slashing',
      reach: 5,
    },
  ],
  flavorText:
    'He practiced for two hundred years until the sword sang. It still sings, off key, twice a turn.',
});
