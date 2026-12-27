import { MonsterSchema, type Monster } from '../../schemas/monster';

export const IRENICUS: Monster = MonsterSchema.parse({
  id: 'irenicus',
  name: 'Velnaris',
  cr: '16',
  size: 'large',
  creatureType: 'humanoid (soulless elf)',
  ac: 22,
  maxHp: 360,
  speed: 30,
  abilityScores: { str: 18, dex: 18, con: 20, int: 22, wis: 17, cha: 21 },
  passivePerception: 17,
  resistances: ['necrotic', 'psychic'],
  actionsPerTurn: 2,
  actions: [
    {
      kind: 'paralyze',
      name: 'Binding Word',
      damage: '6d10+12',
      damageType: 'force',
      saveDC: 22,
      saveAbility: 'wis',
      durationRounds: 2,
      telegraph: {
        chargeText:
          'Velnaris tilts his head and starts a word he used on you in the lab. He finishes it next turn.',
      },
    },
    {
      kind: 'debuff',
      name: 'Leeching Word',
      condition: 'weakened',
      amount: 4,
      saveDC: 21,
      saveAbility: 'con',
      durationRounds: 2,
    },
    {
      kind: 'multiattack',
      name: 'Both Hands',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'Stolen Sun',
      attackBonus: 15,
      damage: '2d12+10',
      damageType: 'force',
      reach: 10,
    },
  ],
  phases: [
    {
      atHpPctBelow: 50,
      name: 'The Slayer',
      transform: true,
      replaceActions: true,
      actionsPerTurn: 3,
      bonusDamage: 3,
      acDelta: -2,
      enterText:
        'Velnaris stares at the light pouring out of his chest. "No. I had it under control." Then the Slayer tears its way out.',
      addActions: [
        {
          kind: 'debuff',
          name: "Slayer's Dread",
          condition: 'frightened',
          saveDC: 21,
          saveAbility: 'wis',
          // 2, not 1: player conditions tick at the START of the player's turn,
          // so a 1-round fear applied on the boss turn expires before the player
          // acts — inert. 2 = exactly one disadvantaged turn, like every other debuff.
          durationRounds: 2,
        },
        {
          kind: 'attack',
          name: "Slayer's Claws",
          attackBonus: 16,
          damage: '2d8+10',
          damageType: 'slashing',
          reach: 10,
          lifeDrain: 0.2,
        },
      ],
    },
  ],
  flavorText:
    'The pale mage who tore your soul out and has been living off it since. At half health, the Slayer he stole from you breaks out of his skin.',
});
