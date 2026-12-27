import { MonsterSchema, type Monster } from '../../schemas/monster';

export const ASCENDANT_SLAYER: Monster = MonsterSchema.parse({
  id: 'ascendant-slayer',
  name: 'Ascendant Slayer',
  cr: '15',
  size: 'large',
  creatureType: 'fiend (slain-god essence)',
  ac: 18,
  maxHp: 208,
  speed: 40,
  abilityScores: { str: 21, dex: 18, con: 19, int: 10, wis: 12, cha: 16 },
  passivePerception: 14,
  resistances: ['necrotic', 'poison'],
  actions: [
    {
      kind: 'multiattack',
      name: 'Frenzy',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Bloody Claws',
      attackBonus: 13,
      damage: '2d10+8',
      damageType: 'necrotic',
      reach: 5,
      lifeDrain: 0.3,
    },
  ],
  bossMechanic: 'battle-rage',
  flavorText:
    'The Slayer followed you into this life. It has practiced more than you have, and every scratch it gives you heals it a little.',
});
