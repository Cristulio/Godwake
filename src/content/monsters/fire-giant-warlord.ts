import { MonsterSchema, type Monster } from '../../schemas/monster';

export const FIRE_GIANT_WARLORD: Monster = MonsterSchema.parse({
  id: 'fire-giant-warlord',
  name: 'Fire-Giant Warlord',
  cr: '14',
  size: 'huge',
  creatureType: 'giant',
  ac: 21,
  maxHp: 300,
  speed: 30,
  abilityScores: { str: 25, dex: 12, con: 22, int: 13, wis: 16, cha: 15 },
  passivePerception: 16,
  resistances: ['bludgeoning'],
  immunities: ['fire'],
  actions: [
    {
      kind: 'multiattack',
      name: 'Double Chop',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Burning Axe',
      attackBonus: 14,
      damage: '2d12+9',
      damageType: 'fire',
      reach: 15,
    },
    {
      kind: 'sustain',
      name: 'Cauterize',
      target: 'self',
      heal: '4d8',
      cooldownRounds: 2,
    },
  ],
  flavorText:
    'Captain of a whole wing of the siege. Below half health he burns his wounds shut and keeps swinging, twice a turn.',
});
