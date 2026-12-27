import { MonsterSchema, type Monster } from '../../schemas/monster';

export const FALLEN_ARCHON: Monster = MonsterSchema.parse({
  id: 'fallen-archon',
  name: 'Fallen Archon',
  cr: '7',
  size: 'large',
  creatureType: 'celestial',
  ac: 17,
  maxHp: 100,
  speed: 30,
  abilityScores: { str: 19, dex: 14, con: 18, int: 12, wis: 15, cha: 16 },
  passivePerception: 14,
  resistances: ['radiant'],
  bossMechanic: 'battle-rage',
  actions: [
    {
      kind: 'multiattack',
      name: 'Twin Judgment',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: "Archon's Greatsword",
      attackBonus: 9,
      damage: '2d8+6',
      damageType: 'radiant',
      reach: 10,
    },
  ],
  flavorText:
    "He led the god's last army and lost all of it. He still won't sit down, and he hits harder once he's hurt.",
});
