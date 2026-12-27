import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DROWNED_CUSTODIAN: Monster = MonsterSchema.parse({
  id: 'drowned-custodian',
  name: 'The Drowned Custodian',
  cr: '11',
  size: 'large',
  creatureType: 'undead (keeper)',
  ac: 20,
  maxHp: 210,
  speed: 30,
  abilityScores: { str: 20, dex: 15, con: 20, int: 19, wis: 20, cha: 18 },
  passivePerception: 20,
  resistances: ['cold', 'psychic'],
  bossMechanic: 'battle-rage',
  actions: [
    {
      kind: 'paralyze',
      name: 'Read Your Name',
      saveDC: 19,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'sustain',
      name: 'Drink the Flood',
      target: 'self',
      // 210-HP boss whose whole identity is a self-heal you must out-race; 3d8
      // (~13, ~6% of max) was negligible and rolled an embarrassing 8. 4d8+12
      // (~30 avg, floor 16) makes each draught a real chunk to claw back past.
      heal: '4d8+12',
      cooldownRounds: 6,
    },
    {
      kind: 'summon',
      name: 'Call an Acolyte',
      summonDefId: 'drowned-acolyte',
      count: 1,
      maxActive: 1,
      minRound: 2,
      cooldownRounds: 3,
    },
    {
      kind: 'debuff',
      name: 'Tidal Surge',
      condition: 'restrained',
      damage: '4d10+10',
      damageType: 'cold',
      saveDC: 17,
      saveAbility: 'str',
      durationRounds: 2,
      telegraph: {
        chargeText:
          'The black water runs off the floor and piles up behind the Custodian. It crashes down next turn.',
      },
    },
    {
      kind: 'multiattack',
      name: 'Close the Book',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Black Water',
      attackBonus: 12,
      damage: '2d10+8',
      damageType: 'cold',
      reach: 10,
    },
  ],
  flavorText:
    'The librarian who flooded the Archive so nobody could read its books. Below half health he drinks the flood to close his wounds.',
});
