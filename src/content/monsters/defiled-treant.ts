import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DEFILED_TREANT: Monster = MonsterSchema.parse({
  id: 'defiled-treant',
  name: 'Defiled Treant',
  cr: '11',
  size: 'huge',
  creatureType: 'plant',
  ac: 18,
  maxHp: 184,
  speed: 20,
  abilityScores: { str: 22, dex: 8, con: 21, int: 12, wis: 16, cha: 12 },
  passivePerception: 13,
  resistances: ['bludgeoning', 'piercing'],
  vulnerabilities: ['fire'],
  actions: [
    {
      kind: 'debuff',
      name: 'Snaring Roots',
      condition: 'restrained',
      saveDC: 17,
      saveAbility: 'str',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Crushing Branch',
      attackBonus: 13,
      damage: '3d10+19',
      damageType: 'bludgeoning',
      reach: 10,
      telegraph: {
        chargeText: 'The tree leans back and lifts its biggest branch. It comes down next turn.',
      },
    },
  ],
  flavorText:
    'A guardian tree gone rotten from the roots up. The roots grab your legs first, then the branches come down.',
});
