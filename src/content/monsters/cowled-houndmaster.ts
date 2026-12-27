import { MonsterSchema, type Monster } from '../../schemas/monster';

export const COWLED_HOUNDMASTER: Monster = MonsterSchema.parse({
  id: 'cowled-houndmaster',
  name: 'Veiled Houndmaster',
  cr: '3',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 15,
  maxHp: 50,
  speed: 30,
  abilityScores: { str: 11, dex: 14, con: 13, int: 15, wis: 14, cha: 13 },
  passivePerception: 13,
  actions: [
    {
      kind: 'summon',
      name: 'Loose a Hound',
      summonDefId: 'shadow-hound',
      count: 1,
      maxActive: 2,
      cooldownRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Binding Lash',
      attackBonus: 6,
      damage: '2d6+4',
      damageType: 'force',
      reach: 10,
    },
  ],
  resistances: ['necrotic'],
  flavorText:
    "He feeds the Veiled Court's shadow hounds and has the scars to show for it. He'll keep letting them off the leash until you stop him.",
});
