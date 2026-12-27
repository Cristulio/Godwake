import { MonsterSchema, type Monster } from '../../schemas/monster';

export const BURNING_DEAD: Monster = MonsterSchema.parse({
  id: 'burning-dead',
  name: 'Burning Dead',
  cr: '10',
  size: 'medium',
  creatureType: 'undead',
  ac: 18,
  maxHp: 146,
  speed: 30,
  abilityScores: { str: 15, dex: 12, con: 16, int: 6, wis: 9, cha: 8 },
  passivePerception: 9,
  resistances: ['fire', 'necrotic'],
  immunities: ['poison'],
  actions: [
    {
      kind: 'attack',
      name: 'Burning Grasp',
      attackBonus: 11,
      damage: '2d8+6',
      damageType: 'fire',
      reach: 5,
    },
    {
      kind: 'debuff',
      name: 'Silent Scream',
      condition: 'frightened',
      saveDC: 18,
      saveAbility: 'wis',
      durationRounds: 2,
    },
  ],
  flavorText:
    'Somebody from Karthen, dead and still on fire. The voice burned away, but the face never stopped screaming.',
});
