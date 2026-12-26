import { MonsterSchema, type Monster } from '../../schemas/monster';

export const TIDEBOUND_CODEX: Monster = MonsterSchema.parse({
  id: 'tidebound-codex',
  name: 'Tidebound Codex',
  cr: '10',
  size: 'large',
  creatureType: 'construct',
  ac: 19,
  maxHp: 170,
  speed: 20,
  abilityScores: { str: 20, dex: 9, con: 19, int: 10, wis: 14, cha: 8 },
  passivePerception: 12,
  resistances: ['bludgeoning', 'cold', 'poison'],
  actions: [
    {
      kind: 'summon',
      name: 'Shed Pages',
      summonDefId: 'page-wraith',
      count: 1,
      maxActive: 1,
      cooldownRounds: 4,
    },
    {
      kind: 'attack',
      name: 'Slam Shut',
      attackBonus: 11,
      damage: '2d10+7',
      damageType: 'bludgeoning',
      reach: 10,
    },
  ],
  flavorText:
    'A giant book that guards the forbidden shelves. It lets nothing out except its own loose pages, and those bite.',
});
