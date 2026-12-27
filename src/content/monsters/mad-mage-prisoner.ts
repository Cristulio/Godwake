import { MonsterSchema, type Monster } from '../../schemas/monster';

// Magic Missile never misses on paper. The high attack bonus stands in for that.
export const MAD_MAGE_PRISONER: Monster = MonsterSchema.parse({
  id: 'mad-mage-prisoner',
  name: 'Mad Mage Prisoner',
  cr: '2',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 13,
  maxHp: 50,
  speed: 30,
  abilityScores: { str: 8, dex: 12, con: 11, int: 16, wis: 8, cha: 9 },
  passivePerception: 9,
  actions: [
    {
      kind: 'attack',
      name: 'Magic Missile',
      attackBonus: 8,
      damage: '6d4+8',
      damageType: 'force',
      range: [120, 120],
      telegraph: {
        chargeText:
          'The mage counts the missiles floating around his head. He lets them go next turn.',
      },
    },
  ],
  flavorText:
    'Prison took everything from him except one spell. He throws Magic Missile at the walls, the rats and you, and he hardly ever misses.',
});
