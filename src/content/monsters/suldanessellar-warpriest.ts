import { MonsterSchema, type Monster } from '../../schemas/monster';

export const SULDANESSELLAR_WARPRIEST: Monster = MonsterSchema.parse({
  id: 'suldanessellar-warpriest',
  name: 'Corrupted War-Priest',
  cr: '11',
  size: 'medium',
  creatureType: 'humanoid (elf)',
  ac: 19,
  maxHp: 152,
  speed: 30,
  abilityScores: { str: 14, dex: 13, con: 16, int: 14, wis: 19, cha: 16 },
  passivePerception: 17,
  resistances: ['necrotic', 'radiant'],
  actions: [
    {
      kind: 'sustain',
      name: 'False Blessing',
      target: 'ally',
      heal: '3d8+4',
      cooldownRounds: 2,
    },
    {
      kind: 'debuff',
      name: 'Weakening Hymn',
      condition: 'weakened',
      saveDC: 18,
      saveAbility: 'wis',
      durationRounds: 3,
      amount: 4,
    },
    {
      kind: 'attack',
      name: 'Mace',
      attackBonus: 12,
      damage: '2d8+7',
      damageType: 'bludgeoning',
      reach: 5,
    },
  ],
  flavorText:
    "A healer from the Oakfather's temple who now heals the enemy. His hymn takes the strength out of your arms.",
});
