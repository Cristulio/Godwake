import { MonsterSchema, type Monster } from '../../schemas/monster';

export const ESSENCE_WARDEN: Monster = MonsterSchema.parse({
  id: 'essence-warden',
  name: 'Warden of the Pools',
  cr: '14',
  size: 'medium',
  creatureType: 'fiend (cultist)',
  ac: 21,
  maxHp: 215,
  speed: 30,
  abilityScores: { str: 17, dex: 14, con: 18, int: 14, wis: 18, cha: 16 },
  passivePerception: 16,
  resistances: ['necrotic', 'poison', 'radiant'],
  actions: [
    {
      kind: 'sustain',
      name: 'Ladle the Pools',
      target: 'ally',
      heal: '3d8',
      wardTempHp: 24,
      cooldownRounds: 2,
    },
    {
      kind: 'debuff',
      name: 'Blood Spray',
      condition: 'blinded',
      saveDC: 20,
      saveAbility: 'con',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: "Warden's Staff",
      attackBonus: 15,
      damage: '2d12+9',
      damageType: 'bludgeoning',
      reach: 10,
    },
  ],
  flavorText:
    "He minds the pools at the Throne and ladles some out for any ally who's hurt. The next ladle goes in your eyes.",
});
