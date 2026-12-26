import { MonsterSchema, type Monster, type MonsterSummon } from '../../schemas/monster';

const COURT_GUARD_SUMMON: MonsterSummon = {
  kind: 'summon',
  name: 'Call the Bailiff',
  summonDefId: 'slaver-cuirassier',
  count: 1,
  maxActive: 1,
  minRound: 2,
  cooldownRounds: 3,
};

// The opening hold stays at two rounds and DC 11: at three rounds low-Wisdom martials were chain-locked in the boss sim.
export const ATHKATLA_MAGISTRATE: Monster = MonsterSchema.parse({
  id: 'athkatla-magistrate',
  name: 'The Magistrate',
  cr: '4',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 14,
  maxHp: 52,
  speed: 30,
  abilityScores: { str: 9, dex: 14, con: 12, int: 18, wis: 14, cha: 13 },
  passivePerception: 12,
  actions: [
    {
      kind: 'paralyze',
      name: 'Hold Person',
      saveDC: 11,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    COURT_GUARD_SUMMON,
    {
      kind: 'attack',
      name: 'Mind Spike',
      attackBonus: 7,
      damage: '3d6+4',
      damageType: 'psychic',
      range: [60, 120],
    },
  ],
  phases: [
    {
      atHpPctBelow: 50,
      name: 'The Sentence',
      enterText:
        'The Magistrate stands and straightens his robe. "The court has heard enough. Guilty."',
      replaceActions: true,
      addActions: [
        COURT_GUARD_SUMMON,
        {
          kind: 'attack',
          name: 'Sentence',
          attackBonus: 7,
          damage: '4d6+4',
          damageType: 'psychic',
          range: [60, 120],
          telegraph: {
            chargeText:
              'The Magistrate lifts his gavel and starts reading your sentence. He finishes next turn.',
          },
        },
      ],
    },
  ],
  resistances: ['psychic'],
  flavorText:
    "He signs death warrants over breakfast. First he freezes you in place and calls a bailiff. Once you've made him bleed, he passes sentence.",
});
