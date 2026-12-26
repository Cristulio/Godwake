import { MonsterSchema, type Monster } from '../../schemas/monster';

export const INK_DROWNED_SCHOLAR: Monster = MonsterSchema.parse({
  id: 'ink-drowned-scholar',
  name: 'Ink-Drowned Scholar',
  cr: '8',
  size: 'medium',
  creatureType: 'aberration',
  ac: 18,
  maxHp: 112,
  speed: 30,
  abilityScores: { str: 12, dex: 16, con: 16, int: 18, wis: 15, cha: 14 },
  passivePerception: 14,
  resistances: ['acid', 'poison'],
  actions: [
    {
      kind: 'debuff',
      name: 'Ink Spit',
      condition: 'blinded',
      saveDC: 17,
      saveAbility: 'con',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Acid Ink',
      attackBonus: 10,
      damage: '2d8+6',
      damageType: 'acid',
      reach: 10,
    },
  ],
  flavorText:
    'He read what the Archive was hiding, and the ink got into him. He spits it in your eyes before he swings.',
});
