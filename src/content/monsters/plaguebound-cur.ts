import { MonsterSchema, type Monster } from '../../schemas/monster';

export const PLAGUEBOUND_CUR: Monster = MonsterSchema.parse({
  id: 'plaguebound-cur',
  name: 'Plaguebound Cur',
  cr: '1',
  size: 'medium',
  creatureType: 'beast',
  ac: 13,
  maxHp: 28,
  speed: 40,
  abilityScores: { str: 14, dex: 13, con: 14, int: 3, wis: 12, cha: 6 },
  passivePerception: 13,
  immunities: ['poison'],
  actions: [
    {
      kind: 'attack',
      name: 'Rotten Bite',
      attackBonus: 5,
      damage: '1d8+3',
      damageType: 'piercing',
      reach: 5,
    },
    {
      kind: 'debuff',
      name: 'Plague Breath',
      condition: 'poisoned',
      saveDC: 11,
      saveAbility: 'con',
      durationRounds: 3,
    },
  ],
  flavorText:
    "The duergar's guard dog, fed on whatever the cells leave behind. Its breath will poison you, and it pants a lot.",
});
