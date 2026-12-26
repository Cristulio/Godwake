import { MonsterSchema, type Monster } from '../../schemas/monster';

// One statue at a time: with more, the ambushers outlasted their own boss.
export const SENDAI: Monster = MonsterSchema.parse({
  id: 'sendai',
  name: 'Szendra',
  cr: '15',
  size: 'medium',
  creatureType: 'humanoid (drow Slainkin)',
  ac: 21,
  maxHp: 300,
  speed: 30,
  abilityScores: { str: 14, dex: 18, con: 16, int: 15, wis: 18, cha: 18 },
  passivePerception: 17,
  resistances: ['poison', 'necrotic'],
  bossMechanic: 'battle-rage',
  actions: [
    {
      kind: 'paralyze',
      name: 'Stone Stare',
      saveDC: 20,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: "Matron's Mace",
      attackBonus: 15,
      damage: '2d10+8',
      damageType: 'bludgeoning',
      reach: 5,
    },
    {
      kind: 'multiattack',
      name: "Matron's Wrath",
      attacks: 2,
    },
    {
      kind: 'summon',
      name: 'Wake a Statue',
      summonDefId: 'petrified-ambusher',
      count: 1,
      maxActive: 1,
      cooldownRounds: 3,
    },
  ],
  flavorText:
    "She turned her own people to stone because statues don't plot against you. Whenever she wants help, she wakes one up.",
});
