import { MonsterSchema, type Monster } from '../../schemas/monster';

export const THE_UNMADE: Monster = MonsterSchema.parse({
  id: 'the-unmade',
  name: 'The Unmade',
  cr: '10',
  size: 'large',
  creatureType: 'aberration (primordial)',
  ac: 19,
  maxHp: 184,
  speed: 30,
  abilityScores: { str: 20, dex: 16, con: 19, int: 18, wis: 20, cha: 22 },
  passivePerception: 20,
  resistances: ['force', 'necrotic'],
  actions: [
    {
      kind: 'paralyze',
      name: 'Unmaking',
      damage: '4d10+10',
      damageType: 'force',
      saveDC: 18,
      saveAbility: 'wis',
      durationRounds: 2,
      telegraph: {
        chargeText:
          'The Unmade stops noticing you. Next turn your body will stop noticing you too.',
        windUpRounds: 1,
      },
    },
    {
      kind: 'summon',
      name: 'Drop Anchor',
      summonDefId: 'witness-mote',
      once: true,
    },
    {
      kind: 'multiattack',
      name: 'First Turning',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Turning Hand',
      attackBonus: 11,
      damage: '2d10+7',
      damageType: 'force',
      reach: 10,
    },
  ],
  gate: {
    damageTakenPct: 0.2,
    whileAddAlive: 'witness-mote',
    wardLabel: 'Kill the witness-mote first',
  },
  phases: [
    {
      atHpPctBelow: 50,
      name: 'Refused',
      enterText: 'The Unmade touches its wound. "Nobody has ever told me no. Say it again."',
      bonusDamage: 2,
    },
  ],
  flavorText:
    "It was here before the wheel, and it gave the wheel its first push. While its witness-mote lives, you'll barely scratch it.",
});
