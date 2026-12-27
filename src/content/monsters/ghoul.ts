import { MonsterSchema, type Monster } from '../../schemas/monster';

export const GHOUL: Monster = MonsterSchema.parse({
  id: 'ghoul',
  name: 'Ghoul',
  cr: '1',
  size: 'medium',
  creatureType: 'undead',
  ac: 12,
  maxHp: 26,
  speed: 30,
  abilityScores: { str: 13, dex: 15, con: 10, int: 7, wis: 10, cha: 6 },
  passivePerception: 10,
  immunities: ['poison'],
  actions: [
    {
      kind: 'attack',
      name: 'Filthy Claws',
      attackBonus: 5,
      damage: '1d8+3',
      damageType: 'slashing',
      reach: 5,
    },
    {
      kind: 'debuff',
      name: 'Carrion Rot',
      condition: 'weakened',
      saveDC: 11,
      saveAbility: 'con',
      durationRounds: 2,
      amount: 2,
    },
  ],
  flavorText:
    'It was a person until it got hungry enough. Its claws carry a rot that takes the strength out of your arms.',
});
