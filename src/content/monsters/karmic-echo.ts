import { MonsterSchema, type Monster } from '../../schemas/monster';

export const KARMIC_ECHO: Monster = MonsterSchema.parse({
  id: 'karmic-echo',
  name: 'Karmic Echo',
  cr: '8',
  size: 'medium',
  creatureType: 'aberration',
  ac: 17,
  maxHp: 108,
  speed: 30,
  abilityScores: { str: 11, dex: 16, con: 15, int: 17, wis: 18, cha: 15 },
  passivePerception: 16,
  resistances: ['psychic'],
  actions: [
    {
      kind: 'paralyze',
      name: 'Weight of Lives',
      saveDC: 17,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Echoing Blow',
      attackBonus: 9,
      damage: '3d10+15',
      damageType: 'psychic',
      reach: 5,
      telegraph: {
        chargeText:
          'The ghost repeats your last swing, slowly, until it gets it right. It hits you with it next turn.',
      },
    },
  ],
  flavorText:
    "Every life you've lost, folded into one ghost. It opens by letting you feel their weight, and you can't move under it.",
});
