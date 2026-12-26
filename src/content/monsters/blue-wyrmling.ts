import { MonsterSchema, type Monster } from '../../schemas/monster';

export const BLUE_WYRMLING: Monster = MonsterSchema.parse({
  id: 'blue-wyrmling',
  name: 'Blue Wyrmling',
  cr: '12',
  size: 'medium',
  creatureType: 'dragon',
  ac: 20,
  maxHp: 186,
  speed: 30,
  abilityScores: { str: 17, dex: 14, con: 17, int: 12, wis: 11, cha: 15 },
  passivePerception: 13,
  immunities: ['lightning'],
  actions: [
    {
      kind: 'attack',
      name: 'Lightning Bite',
      attackBonus: 13,
      damage: '2d8+7',
      damageType: 'lightning',
      reach: 5,
    },
    {
      kind: 'multiattack',
      name: 'Snapping Frenzy',
      attacks: 2,
    },
  ],
  flavorText:
    "One of Korvazel's many children, as big as a calf and still growing. It bites with lightning, twice a turn.",
});
