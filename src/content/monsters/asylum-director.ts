import { MonsterSchema, type Monster } from '../../schemas/monster';

// DC 13, no higher: at DC 15 a Wisdom 12 wizard failed the opening hold about 70% of the time, and hits on a held hero crit.
export const ASYLUM_DIRECTOR: Monster = MonsterSchema.parse({
  id: 'asylum-director',
  name: 'The Asylum Director',
  cr: '5',
  size: 'medium',
  creatureType: 'humanoid (human)',
  ac: 15,
  maxHp: 78,
  speed: 30,
  abilityScores: { str: 14, dex: 14, con: 14, int: 18, wis: 16, cha: 14 },
  passivePerception: 13,
  actions: [
    {
      kind: 'paralyze',
      name: 'Hold Person',
      saveDC: 13,
      saveAbility: 'wis',
      durationRounds: 3,
    },
    {
      kind: 'attack',
      name: 'Long Scalpel',
      attackBonus: 8,
      damage: '2d8+4',
      damageType: 'slashing',
      reach: 10,
    },
  ],
  phases: [
    {
      atHpPctBelow: 50,
      name: 'The Operation',
      enterText: 'The Director sets his scalpel down. "The body was only the waiting room."',
      replaceActions: true,
      addActions: [
        {
          kind: 'debuff',
          name: 'Break the Will',
          condition: 'weakened',
          saveDC: 13,
          saveAbility: 'wis',
          durationRounds: 2,
          amount: 3,
        },
        {
          kind: 'attack',
          name: 'Lobotomy',
          attackBonus: 8,
          damage: '4d8',
          damageType: 'psychic',
          telegraph: {
            chargeText:
              'The Director holds his hands around your head without touching it. He cuts next turn.',
          },
        },
      ],
      bonusDamage: 3,
      transform: true,
    },
  ],
  resistances: ['psychic'],
  flavorText:
    "He was running the Glassreach asylum before anyone kept records. Once he's bleeding he puts the scalpel down and goes straight for your mind.",
});
