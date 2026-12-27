import { MonsterSchema, type Monster } from '../../schemas/monster';

export const BLOOD_FIEND: Monster = MonsterSchema.parse({
  id: 'blood-fiend',
  name: 'Blood-Fiend',
  cr: '13',
  size: 'large',
  creatureType: 'fiend (slain-god essence)',
  ac: 20,
  maxHp: 218,
  speed: 30,
  abilityScores: { str: 19, dex: 16, con: 19, int: 9, wis: 12, cha: 14 },
  passivePerception: 12,
  resistances: ['necrotic', 'poison', 'fire'],
  actions: [
    {
      kind: 'attack',
      name: 'Blood Claws',
      attackBonus: 14,
      damage: '2d12+9',
      damageType: 'necrotic',
      reach: 5,
      lifeDrain: 0.5,
    },
  ],
  flavorText:
    'What a clot grows into if nobody cleans the pools. It drinks from every wound it gives you.',
});
