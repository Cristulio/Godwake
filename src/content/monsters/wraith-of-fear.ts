import { MonsterSchema, type Monster } from '../../schemas/monster';

export const WRAITH_OF_FEAR: Monster = MonsterSchema.parse({
  id: 'wraith-of-fear',
  name: 'Wraith of Fear',
  cr: '11',
  size: 'medium',
  creatureType: 'fiend (sin-manifestation)',
  ac: 19,
  maxHp: 182,
  speed: 30,
  abilityScores: { str: 13, dex: 18, con: 16, int: 14, wis: 18, cha: 19 },
  passivePerception: 14,
  resistances: ['necrotic', 'cold', 'psychic'],
  actions: [
    {
      kind: 'debuff',
      name: 'Your Worst Death',
      condition: 'frightened',
      saveDC: 20,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Cold Hands',
      attackBonus: 13,
      damage: '2d8+8',
      damageType: 'cold',
      reach: 10,
    },
  ],
  flavorText:
    "The trial of Fear. It shows you the death you're most afraid of. You've had plenty to choose from.",
});
