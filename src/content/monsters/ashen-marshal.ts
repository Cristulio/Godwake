import { MonsterSchema, type Monster } from '../../schemas/monster';

export const ASHEN_MARSHAL: Monster = MonsterSchema.parse({
  id: 'ashen-marshal',
  name: 'Dravok, the Ashen Marshal',
  cr: '12',
  size: 'medium',
  creatureType: 'undead (warlord)',
  ac: 21,
  maxHp: 210,
  speed: 30,
  abilityScores: { str: 20, dex: 14, con: 19, int: 13, wis: 16, cha: 18 },
  passivePerception: 16,
  resistances: ['fire', 'necrotic'],
  bossMechanic: 'battle-rage',
  actionsPerTurn: 2,
  actions: [
    {
      kind: 'paralyze',
      name: 'Halt!',
      saveDC: 18,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'debuff',
      name: 'War Horn',
      condition: 'frightened',
      damage: '4d10+8',
      damageType: 'thunder',
      saveDC: 18,
      saveAbility: 'wis',
      durationRounds: 2,
      telegraph: {
        chargeText:
          'Dravok lifts the cracked horn to his mouth, and the whole army stops to listen. He blows it next turn.',
      },
    },
    {
      kind: 'multiattack',
      name: 'Old Drill',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: "Marshal's Blade",
      attackBonus: 13,
      damage: '2d12+5',
      damageType: 'fire',
      reach: 10,
    },
  ],
  phases: [
    {
      atHpPctBelow: 50,
      name: 'Last Charge',
      enterText:
        'Dravok tears off his cloak and shouts over his shoulder. "Second company! On your feet!"',
      acDelta: -2,
      transform: true,
      // replaceActions re-lists the whole kit so the picker walk meets the
      // once-only summon BEFORE the horn — appended actions sit after the base
      // list, where a horn re-charge would preempt the call indefinitely.
      replaceActions: true,
      addActions: [
        {
          kind: 'paralyze',
          name: 'Halt!',
          saveDC: 18,
          saveAbility: 'wis',
          durationRounds: 2,
        },
        {
          kind: 'summon',
          name: 'Call the Line',
          summonDefId: 'slagbound-legionary',
          count: 2,
          once: true,
        },
        {
          kind: 'debuff',
          name: 'War Horn',
          condition: 'frightened',
          damage: '4d10+8',
          damageType: 'thunder',
          saveDC: 18,
          saveAbility: 'wis',
          durationRounds: 2,
          telegraph: {
            chargeText:
              'Dravok lifts the cracked horn to his mouth, and the whole army stops to listen. He blows it next turn.',
          },
        },
        {
          kind: 'debuff',
          name: 'Searing Brand',
          condition: 'weakened',
          saveDC: 18,
          saveAbility: 'con',
          durationRounds: 3,
          amount: 4,
        },
        {
          kind: 'multiattack',
          name: 'Old Drill',
          attacks: 2,
        },
        {
          kind: 'attack',
          name: "Marshal's Blade",
          attackBonus: 13,
          damage: '2d12+5',
          damageType: 'fire',
          reach: 10,
        },
      ],
    },
  ],
  flavorText:
    'Dravok has marched his dead army in circles for a hundred years so he never has to say he lost. Wound him badly and he calls in legionaries.',
});
