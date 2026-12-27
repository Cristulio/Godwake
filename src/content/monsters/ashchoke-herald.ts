import { MonsterSchema, type Monster } from '../../schemas/monster';

export const ASHCHOKE_HERALD: Monster = MonsterSchema.parse({
  id: 'ashchoke-herald',
  name: 'Ashchoke Herald',
  cr: '8',
  size: 'medium',
  creatureType: 'undead',
  ac: 17,
  maxHp: 100,
  speed: 30,
  abilityScores: { str: 11, dex: 14, con: 15, int: 14, wis: 17, cha: 16 },
  passivePerception: 15,
  resistances: ['fire', 'necrotic'],
  actions: [
    {
      kind: 'debuff',
      name: 'Thrown Ash',
      condition: 'blinded',
      saveDC: 17,
      saveAbility: 'con',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Red-Hot Crook',
      attackBonus: 10,
      damage: '2d10+6',
      damageType: 'fire',
      reach: 10,
    },
  ],
  flavorText:
    'He walks ahead of the smoke with a red-hot crook. The ash gets in your eyes first. Then you hear him.',
});
