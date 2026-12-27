import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SULDANESSELLAR_ARCHER: Monster = MonsterSchema.parse({
  id: 'suldanessellar-archer',
  name: 'Charmed Archer',
  cr: '9',
  size: 'medium',
  creatureType: 'humanoid (elf)',
  ac: 17,
  maxHp: 115,
  speed: 30,
  abilityScores: { str: 12, dex: 19, con: 14, int: 13, wis: 15, cha: 12 },
  passivePerception: 16,
  actions: [
    {
      kind: 'attack',
      name: 'Aimed Shot',
      attackBonus: 12,
      damage: '3d8+18',
      damageType: 'piercing',
      range: [80, 320],
      telegraph: {
        chargeText:
          'The archer draws the bow all the way back and holds it there. She shoots next turn.',
      },
    },
  ],
  flavorText:
    'The best shot in Tor Maladin, under a spell. It took her will and left her aim alone.',
});
