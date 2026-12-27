import { MonsterSchema, type Monster } from '../../schemas/monster';

export const MELISSAN: Monster = MonsterSchema.parse({
  id: 'melissan',
  name: 'Maevra',
  cr: '18',
  size: 'medium',
  creatureType: 'fiend (ascending demigod)',
  ac: 24,
  maxHp: 480,
  speed: 30,
  abilityScores: { str: 20, dex: 20, con: 22, int: 20, wis: 22, cha: 24 },
  passivePerception: 19,
  resistances: ['necrotic', 'psychic', 'fire', 'cold', 'radiant'],
  bossMechanic: 'battle-rage',
  actionsPerTurn: 2,
  phases: [
    {
      atHpPctBelow: 50,
      name: 'Ascendant',
      enterText:
        'Maevra\'s kind face cracks like a plate. "I kept you alive for this. Hold still, dear."',
      actionsPerTurn: 3,
      transform: true,
    },
  ],
  actions: [
    {
      kind: 'paralyze',
      name: 'Stop the Heart',
      saveDC: 22,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'summon',
      name: 'Call a Blood-Fiend',
      summonDefId: 'blood-fiend',
      count: 1,
      maxActive: 2,
      cooldownRounds: 3,
    },
    {
      kind: 'sustain',
      name: 'Drink the Pools',
      target: 'self',
      heal: '3d10+6',
      cooldownRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Black Scepter',
      attackBonus: 16,
      damage: '3d10+12',
      damageType: 'necrotic',
      reach: 10,
      telegraph: {
        chargeText:
          'Maevra lifts the black scepter, and the pools climb up toward it. It comes down next turn.',
      },
    },
  ],
  flavorText:
    "She took in the Slain God's orphans, then killed them for what was in their blood. She drinks from the pools to heal and calls fiends out of them.",
});
