import { MonsterSchema, type Monster } from '../../schemas/monster';

export const HALF_GIANT_SIEGEBREAKER: Monster = MonsterSchema.parse({
  id: 'half-giant-siegebreaker',
  name: 'Half-Giant Siegebreaker',
  cr: '11',
  size: 'large',
  creatureType: 'giant',
  ac: 19,
  maxHp: 198,
  speed: 40,
  abilityScores: { str: 21, dex: 11, con: 19, int: 8, wis: 10, cha: 9 },
  passivePerception: 10,
  resistances: ['fire'],
  actions: [
    {
      kind: 'multiattack',
      name: 'Battering',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Siege Hammer',
      attackBonus: 12,
      damage: '2d10+7',
      damageType: 'bludgeoning',
      reach: 10,
    },
  ],
  flavorText: "He broke Karthen's outer gate with that hammer. To him, people are smaller gates.",
});
