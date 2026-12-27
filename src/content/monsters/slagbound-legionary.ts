import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SLAGBOUND_LEGIONARY: Monster = MonsterSchema.parse({
  id: 'slagbound-legionary',
  name: 'Slagbound Legionary',
  cr: '8',
  size: 'medium',
  creatureType: 'undead',
  ac: 19,
  maxHp: 105,
  speed: 25,
  abilityScores: { str: 18, dex: 9, con: 18, int: 7, wis: 10, cha: 8 },
  passivePerception: 10,
  resistances: ['fire', 'bludgeoning', 'poison'],
  actions: [
    {
      kind: 'multiattack',
      name: 'Locked Step',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Shield Bash',
      attackBonus: 10,
      damage: '2d6+5',
      damageType: 'bludgeoning',
      reach: 5,
    },
  ],
  flavorText:
    "The heat welded his armor to him, shield and all. He can't take it off, so he hits you with it, twice a turn.",
});
