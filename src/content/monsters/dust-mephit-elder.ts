import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DUST_MEPHIT_ELDER: Monster = MonsterSchema.parse({
  id: 'dust-mephit-elder',
  name: 'Dust Mephit Elder',
  cr: '1/2',
  size: 'small',
  creatureType: 'elemental',
  ac: 13,
  maxHp: 20,
  speed: 30,
  abilityScores: { str: 7, dex: 15, con: 11, int: 10, wis: 11, cha: 11 },
  passivePerception: 11,
  actions: [
    {
      kind: 'attack',
      name: 'Choking Breath',
      attackBonus: 5,
      damage: '2d6+2',
      damageType: 'poison',
      reach: 5,
    },
    {
      kind: 'debuff',
      name: 'Poison Dust',
      condition: 'poisoned',
      saveDC: 11,
      saveAbility: 'con',
      durationRounds: 2,
    },
  ],
  immunities: ['poison'],
  flavorText:
    'A big old mephit in a stolen crown. Its breath is poison, and one lungful makes you swing wide.',
});
