import { MonsterSchema, type Monster } from '../../schemas/monster';

export const MURDER_HERALD: Monster = MonsterSchema.parse({
  id: 'murder-herald',
  name: 'Herald of the Slainkin',
  cr: '13',
  size: 'medium',
  creatureType: 'fiend (cultist)',
  ac: 20,
  maxHp: 170,
  speed: 30,
  abilityScores: { str: 16, dex: 17, con: 17, int: 15, wis: 16, cha: 18 },
  passivePerception: 15,
  resistances: ['necrotic', 'psychic'],
  actions: [
    {
      kind: 'summon',
      name: 'Stir the Pools',
      summonDefId: 'bhaal-essence-mote',
      count: 1,
      maxActive: 2,
      cooldownRounds: 4,
    },
    {
      kind: 'attack',
      name: "Herald's Censer",
      attackBonus: 14,
      damage: '2d10+9',
      damageType: 'necrotic',
      reach: 10,
    },
  ],
  flavorText:
    "He sang Maevra's praises until his voice gave out. Now he just swings the censer, and things climb out of the pools to listen.",
});
