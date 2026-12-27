import { MonsterSchema, type Monster } from '../../schemas/monster';

export const IMP: Monster = MonsterSchema.parse({
  id: 'imp',
  name: 'Imp Tormentor',
  cr: '1',
  size: 'tiny',
  creatureType: 'fiend (devil)',
  ac: 13,
  maxHp: 16,
  speed: 20,
  abilityScores: { str: 6, dex: 17, con: 13, int: 11, wis: 12, cha: 14 },
  passivePerception: 11,
  actions: [
    {
      kind: 'attack',
      name: 'Sting',
      attackBonus: 5,
      damage: '1d6+3',
      damageType: 'piercing',
      reach: 5,
    },
  ],
  resistances: ['cold'],
  immunities: ['poison'],
  flavorText:
    "A little red devil that sneaked in past the mage's wards. It stings the dust mephits for fun, and now it has you.",
});
