import { MonsterSchema, type Monster } from '../../schemas/monster';

export const COWLED_CONJURER: Monster = MonsterSchema.parse({
  id: 'cowled-conjurer',
  name: 'Veiled Conjurer',
  cr: '3',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 14,
  maxHp: 52,
  speed: 30,
  abilityScores: { str: 9, dex: 14, con: 12, int: 16, wis: 12, cha: 13 },
  passivePerception: 11,
  actions: [
    {
      kind: 'summon',
      name: 'Summon Imp',
      summonDefId: 'imp',
      count: 1,
      maxActive: 1,
      once: true,
      cooldownRounds: 1,
    },
    {
      kind: 'attack',
      name: 'Arcane Bolt',
      attackBonus: 7,
      damage: '2d6+5',
      damageType: 'force',
      range: [60, 120],
    },
  ],
  flavorText:
    "He thinks fighting is for other people, so he starts by summoning an imp. He'll apologize later, to the imp.",
});
