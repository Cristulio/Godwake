import { MonsterSchema, type Monster } from '../../schemas/monster';

export const WARDENS_APPRENTICE: Monster = MonsterSchema.parse({
  id: 'wardens-apprentice',
  name: "Warden's Apprentice",
  cr: '3',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 18,
  maxHp: 66,
  speed: 30,
  abilityScores: { str: 10, dex: 14, con: 13, int: 16, wis: 12, cha: 11 },
  passivePerception: 11,
  actions: [
    {
      kind: 'attack',
      name: 'Dispelling Bolt',
      attackBonus: 7,
      damage: '2d8+5',
      damageType: 'force',
      range: [60, 120],
    },
  ],
  resistances: ['force'],
  flavorText:
    "Three years into her training, she's already better than her teachers at unmaking things. Wards sewn into her robe make her hard to hit.",
});
