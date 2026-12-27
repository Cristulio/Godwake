import { MonsterSchema, type Monster } from '../../schemas/monster';

export const DROW_MATRON_MOTHER: Monster = MonsterSchema.parse({
  id: 'drow-matron-mother',
  name: 'Matron Mother',
  cr: '6',
  size: 'medium',
  creatureType: 'humanoid (elf)',
  ac: 17,
  maxHp: 96,
  speed: 30,
  abilityScores: { str: 11, dex: 16, con: 14, int: 15, wis: 18, cha: 18 },
  passivePerception: 14,
  actions: [
    {
      kind: 'paralyze',
      name: "Spider's Prayer",
      saveDC: 16,
      saveAbility: 'wis',
      durationRounds: 3,
    },
    {
      kind: 'summon',
      name: 'Call a Driderling',
      summonDefId: 'driderling',
      once: true,
    },
    {
      kind: 'debuff',
      name: 'Venom Cloud',
      condition: 'poisoned',
      saveDC: 14,
      saveAbility: 'con',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Venomed Dagger',
      attackBonus: 8,
      damage: '2d8+5',
      damageType: 'poison',
      reach: 5,
    },
  ],
  resistances: ['poison', 'psychic'],
  gate: {
    damageTakenPct: 0.25,
    whileAddAlive: 'driderling',
    wardLabel: 'Kill the driderling first',
  },
  phases: [
    {
      atHpPctBelow: 50,
      name: 'Arachne Watches',
      enterText:
        'The Matron Mother looks up at the ceiling and smiles. "She\'s watching now. Try to die well."',
      bonusDamage: 2,
    },
  ],
  flavorText:
    "She rules one of Zhal Vasha's eight houses and wears her rivals' finger bones. While her driderling lives, your blows barely reach her.",
});
