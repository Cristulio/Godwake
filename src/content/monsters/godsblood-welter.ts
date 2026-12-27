import { MonsterSchema, type Monster } from '../../schemas/monster';

export const GODSBLOOD_WELTER: Monster = MonsterSchema.parse({
  id: 'godsblood-welter',
  name: 'Godsblood Welter',
  cr: '5',
  size: 'large',
  creatureType: 'ooze',
  ac: 14,
  maxHp: 72,
  speed: 20,
  abilityScores: { str: 16, dex: 8, con: 18, int: 3, wis: 10, cha: 5 },
  passivePerception: 10,
  resistances: ['acid', 'necrotic'],
  actions: [
    {
      kind: 'debuff',
      name: 'Weakening Blood',
      condition: 'weakened',
      saveDC: 14,
      saveAbility: 'con',
      durationRounds: 2,
      amount: 4,
    },
    {
      kind: 'attack',
      name: 'Acid Limb',
      attackBonus: 8,
      damage: '2d8+5',
      damageType: 'acid',
      reach: 10,
    },
  ],
  flavorText:
    "A puddle of a dead god's blood that learned to crawl. The skulls in it belong to people who tried to bottle it.",
});
