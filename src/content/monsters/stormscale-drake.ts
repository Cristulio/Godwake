import { MonsterSchema, type Monster } from '../../schemas/monster';

export const STORMSCALE_DRAKE: Monster = MonsterSchema.parse({
  id: 'stormscale-drake',
  name: 'Stormscale Drake',
  cr: '13',
  size: 'large',
  creatureType: 'dragon',
  ac: 20,
  maxHp: 218,
  speed: 40,
  abilityScores: { str: 19, dex: 13, con: 18, int: 6, wis: 12, cha: 9 },
  passivePerception: 12,
  immunities: ['lightning'],
  resistances: ['thunder'],
  actions: [
    {
      kind: 'attack',
      name: 'Storm Bite',
      attackBonus: 14,
      damage: '2d10+8',
      damageType: 'lightning',
      reach: 10,
    },
    {
      kind: 'multiattack',
      name: 'Double Bite',
      attacks: 2,
    },
    {
      kind: 'debuff',
      name: 'Thunder Roar',
      condition: 'frightened',
      saveDC: 18,
      saveAbility: 'wis',
      durationRounds: 2,
    },
  ],
  flavorText:
    "Korvazel's idea of a guard dog: wings, lightning and no manners. It roars to scare you, then bites twice a turn.",
});
