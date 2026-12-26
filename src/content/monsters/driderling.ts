import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DRIDERLING: Monster = MonsterSchema.parse({
  id: 'driderling',
  name: 'Driderling',
  cr: '2',
  size: 'small',
  creatureType: 'monstrosity',
  ac: 15,
  maxHp: 40,
  speed: 40,
  abilityScores: { str: 11, dex: 16, con: 12, int: 4, wis: 10, cha: 5 },
  passivePerception: 12,
  actions: [
    {
      kind: 'attack',
      name: 'Venomous Bite',
      attackBonus: 6,
      damage: '2d8+3',
      damageType: 'poison',
      reach: 5,
    },
  ],
  resistances: ['poison'],
  flavorText:
    'A runt the drow priestesses threw out. It lives in the lower corridors of Zhal Vasha and grew up on slaves who took a wrong turn.',
});
