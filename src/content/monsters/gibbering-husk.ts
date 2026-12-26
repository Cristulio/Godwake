import { MonsterSchema, type Monster } from '../../schemas/monster';

export const GIBBERING_HUSK: Monster = MonsterSchema.parse({
  id: 'gibbering-husk',
  name: 'Gibbering Husk',
  cr: '3',
  size: 'medium',
  creatureType: 'aberration',
  ac: 14,
  maxHp: 66,
  speed: 20,
  abilityScores: { str: 14, dex: 10, con: 14, int: 6, wis: 13, cha: 8 },
  passivePerception: 11,
  resistances: ['psychic'],
  actions: [
    {
      kind: 'attack',
      name: 'Heavy Slam',
      attackBonus: 7,
      damage: '2d8+5',
      damageType: 'bludgeoning',
      reach: 5,
    },
    {
      kind: 'debuff',
      name: 'Hundred Voices',
      condition: 'blinded',
      saveDC: 13,
      saveAbility: 'wis',
      durationRounds: 3,
    },
  ],
  flavorText:
    "It used to be a patient. A hundred voices come out of it at once, and while they talk you can't see the room.",
});
