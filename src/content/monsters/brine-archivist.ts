import { MonsterSchema, type Monster } from '../../schemas/monster';

export const BRINE_ARCHIVIST: Monster = MonsterSchema.parse({
  id: 'brine-archivist',
  name: 'Brine-Archivist',
  cr: '8',
  size: 'medium',
  creatureType: 'undead',
  ac: 18,
  maxHp: 104,
  speed: 30,
  abilityScores: { str: 13, dex: 14, con: 16, int: 15, wis: 18, cha: 13 },
  passivePerception: 15,
  resistances: ['cold', 'necrotic'],
  actions: [
    {
      kind: 'sustain',
      name: 'Reshelve',
      target: 'ally',
      heal: '3d8',
      wardTempHp: 18,
      cooldownRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Book Chain',
      attackBonus: 9,
      damage: '3d6+13',
      damageType: 'cold',
      reach: 10,
      telegraph: {
        chargeText:
          'The archivist hooks his heaviest book onto the chain and starts to spin it. It lands next turn.',
      },
    },
  ],
  flavorText:
    "He still looks after the lowest shelves. Break one of his colleagues and he'll put the pieces back in order, standing up.",
});
