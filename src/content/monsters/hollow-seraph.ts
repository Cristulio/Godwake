import { MonsterSchema, type Monster } from '../../schemas/monster';

export const HOLLOW_SERAPH: Monster = MonsterSchema.parse({
  id: 'hollow-seraph',
  name: 'Hollow Seraph',
  cr: '5',
  size: 'medium',
  creatureType: 'celestial',
  ac: 16,
  maxHp: 68,
  speed: 30,
  abilityScores: { str: 17, dex: 15, con: 16, int: 8, wis: 13, cha: 12 },
  passivePerception: 13,
  resistances: ['radiant'],
  actions: [
    {
      kind: 'multiattack',
      name: 'Sword Drill',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Cold Light Blade',
      attackBonus: 8,
      damage: '2d8+4',
      damageType: 'radiant',
      reach: 5,
    },
  ],
  flavorText:
    'Wings, armor and a sword, with no angel left inside. The armor still knows its drills and strikes twice a turn.',
});
