import { MonsterSchema, type Monster } from '../../schemas/monster';

export const FATE_SPINNER: Monster = MonsterSchema.parse({
  id: 'fate-spinner',
  name: 'Fate-Spinner',
  cr: '7',
  size: 'medium',
  creatureType: 'aberration',
  ac: 17,
  maxHp: 98,
  speed: 30,
  abilityScores: { str: 12, dex: 17, con: 14, int: 16, wis: 16, cha: 14 },
  passivePerception: 15,
  resistances: ['force', 'psychic'],
  actions: [
    {
      kind: 'debuff',
      name: 'Binding Skein',
      condition: 'restrained',
      saveDC: 16,
      saveAbility: 'dex',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Thread Lash',
      attackBonus: 9,
      damage: '2d8+5',
      damageType: 'force',
      reach: 10,
    },
  ],
  flavorText:
    "She has measured your thread after every death. She ties your arms first, because last time you wouldn't hold still.",
});
