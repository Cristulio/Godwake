import { MonsterSchema, type Monster } from '../../schemas/monster';

export const HOLLOW_SAGE: Monster = MonsterSchema.parse({
  id: 'hollow-sage',
  name: 'Hollow Sage',
  cr: '3',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 14,
  maxHp: 64,
  speed: 30,
  abilityScores: { str: 9, dex: 13, con: 12, int: 14, wis: 16, cha: 8 },
  passivePerception: 13,
  actions: [
    {
      kind: 'paralyze',
      name: 'Empty Stare',
      saveDC: 13,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Withering Touch',
      attackBonus: 7,
      damage: '2d8+4',
      damageType: 'necrotic',
      reach: 5,
    },
  ],
  resistances: ['psychic', 'necrotic'],
  flavorText:
    "An experiment burned out this scholar's mind and left the spells running. Meet his eyes at the start of a fight and you freeze.",
});
