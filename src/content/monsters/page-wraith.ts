import { MonsterSchema, type Monster } from '../../schemas/monster';

export const PAGE_WRAITH: Monster = MonsterSchema.parse({
  id: 'page-wraith',
  name: 'Page-Wraith',
  cr: '7',
  size: 'medium',
  creatureType: 'undead',
  ac: 17,
  maxHp: 100,
  speed: 30,
  abilityScores: { str: 14, dex: 18, con: 15, int: 9, wis: 11, cha: 12 },
  passivePerception: 11,
  resistances: ['cold', 'slashing'],
  actions: [
    {
      kind: 'attack',
      name: 'Paper Swarm',
      attackBonus: 9,
      damage: '3d6+13',
      damageType: 'slashing',
      reach: 5,
      lifeDrain: 0.5,
      telegraph: {
        chargeText: 'The pages turn their edges toward you, every one of them. They fly next turn.',
      },
    },
  ],
  flavorText:
    'Loose pages that learned to fly in the dark. They cut like any paper does, and they drink what comes out.',
});
