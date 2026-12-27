import { MonsterSchema, type Monster } from '../../schemas/monster';

export const EMBER_CONSCRIPT: Monster = MonsterSchema.parse({
  id: 'ember-conscript',
  name: 'Ember-Conscript',
  cr: '7',
  size: 'medium',
  creatureType: 'undead',
  ac: 17,
  maxHp: 92,
  speed: 30,
  abilityScores: { str: 17, dex: 12, con: 16, int: 6, wis: 8, cha: 6 },
  passivePerception: 9,
  resistances: ['fire', 'necrotic'],
  actions: [
    {
      kind: 'multiattack',
      name: 'Marching Beat',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Burning Sword',
      attackBonus: 8,
      damage: '1d10+5',
      damageType: 'fire',
      reach: 5,
    },
  ],
  flavorText:
    'Nobody told him the war was over. He swings twice a turn, to the beat of a drum that burned years ago.',
});
