import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DEATHLESS_ASCENDANT: Monster = MonsterSchema.parse({
  id: 'deathless-ascendant',
  name: 'Deathless Ascendant',
  cr: '14',
  size: 'medium',
  creatureType: 'undead (twice-ascended)',
  ac: 19,
  maxHp: 198,
  speed: 30,
  abilityScores: { str: 19, dex: 14, con: 20, int: 12, wis: 16, cha: 18 },
  passivePerception: 14,
  resistances: ['necrotic', 'poison', 'radiant'],
  actions: [
    {
      kind: 'sustain',
      name: 'Refuse to Die',
      target: 'self',
      heal: '4d8',
      cooldownRounds: 2,
    },
    {
      kind: 'debuff',
      name: 'Every Death',
      condition: 'frightened',
      saveDC: 17,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Worn Sword',
      attackBonus: 12,
      damage: '2d12+6',
      damageType: 'slashing',
      reach: 5,
    },
  ],
  bossMechanic: 'battle-rage',
  flavorText:
    "It has already won the climb you're on, twice, and nobody would let it stop. Below half health it keeps refusing to die.",
});
