import { MonsterSchema, type Monster } from '../../schemas/monster';

export const IMP_NEEDLER: Monster = MonsterSchema.parse({
  id: 'imp-needler',
  name: 'Imp Needler',
  cr: '1',
  size: 'tiny',
  creatureType: 'fiend (devil)',
  ac: 13,
  maxHp: 24,
  speed: 40,
  abilityScores: { str: 6, dex: 17, con: 13, int: 11, wis: 12, cha: 14 },
  passivePerception: 11,
  actions: [
    {
      kind: 'debuff',
      name: 'Poison Barb',
      condition: 'poisoned',
      saveDC: 11,
      saveAbility: 'con',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Fire Bolt',
      attackBonus: 5,
      damage: '1d6+3',
      damageType: 'fire',
      range: [40, 120],
    },
  ],
  resistances: ['cold'],
  immunities: ['poison'],
  flavorText:
    "It thinks it runs this dungeon and that the hobgoblins haven't heard yet. It poisons you first, then starts throwing fire.",
});
