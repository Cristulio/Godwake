import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DROW_WAR_PRIESTESS: Monster = MonsterSchema.parse({
  id: 'drow-war-priestess',
  name: 'Drow War-Priestess',
  cr: '4',
  size: 'medium',
  creatureType: 'humanoid (elf)',
  ac: 17,
  maxHp: 66,
  speed: 30,
  abilityScores: { str: 11, dex: 15, con: 13, int: 13, wis: 16, cha: 15 },
  passivePerception: 13,
  resistances: ['poison'],
  actions: [
    {
      kind: 'sustain',
      name: "Arachne's Mending",
      target: 'ally',
      heal: '2d6',
      wardTempHp: 12,
      cooldownRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Spiked Mace',
      attackBonus: 8,
      damage: '2d8+5',
      damageType: 'piercing',
      reach: 10,
    },
  ],
  flavorText:
    "She patches up her house's warriors for as long as they're useful. Today they are, so any cut you make on them won't stay open.",
});
