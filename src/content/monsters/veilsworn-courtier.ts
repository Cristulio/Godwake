import { MonsterSchema, type Monster } from '../../schemas/monster';

export const VEILSWORN_COURTIER: Monster = MonsterSchema.parse({
  id: 'veilsworn-courtier',
  name: 'Veilsworn Courtier',
  cr: '9',
  size: 'medium',
  creatureType: 'undead',
  ac: 18,
  maxHp: 118,
  speed: 30,
  abilityScores: { str: 14, dex: 18, con: 16, int: 15, wis: 16, cha: 19 },
  passivePerception: 14,
  resistances: ['psychic', 'poison'],
  actions: [
    {
      kind: 'debuff',
      name: 'Familiar Face',
      condition: 'frightened',
      saveDC: 18,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Bladed Fan',
      attackBonus: 12,
      damage: '2d12+7',
      damageType: 'piercing',
      reach: 5,
    },
  ],
  flavorText:
    'At court she did her killing with gossip. Now she shows you the face of somebody you hurt, and there are blades in the fan.',
});
