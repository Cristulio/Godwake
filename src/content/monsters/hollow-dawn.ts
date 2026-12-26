import { MonsterSchema, type Monster } from '../../schemas/monster';

export const HOLLOW_DAWN: Monster = MonsterSchema.parse({
  id: 'hollow-dawn',
  name: 'Aurelach, the Hollow Dawn',
  cr: '8',
  size: 'large',
  creatureType: 'celestial (fallen god)',
  ac: 18,
  maxHp: 128,
  speed: 40,
  abilityScores: { str: 20, dex: 16, con: 20, int: 16, wis: 20, cha: 22 },
  passivePerception: 16,
  resistances: ['radiant', 'necrotic'],
  immunities: ['psychic'],
  actions: [
    {
      kind: 'paralyze',
      name: "Dawn's Command",
      saveDC: 15,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'summon',
      name: 'Call a Seraph',
      summonDefId: 'hollow-seraph',
      once: true,
    },
    {
      kind: 'debuff',
      name: 'False Mornings',
      condition: 'frightened',
      saveDC: 15,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'multiattack',
      name: 'Daybreak',
      attacks: 2,
    },
    {
      kind: 'attack',
      name: 'First Light',
      attackBonus: 10,
      damage: '2d8+6',
      damageType: 'radiant',
      reach: 10,
    },
  ],
  phases: [
    {
      atHpPctBelow: 50,
      name: 'The Last Morning',
      enterText:
        'Aurelach lets the false dawns go out. "No more mornings after this one. Make it count."',
      bonusDamage: 2,
    },
  ],
  flavorText:
    "A god of sunrise who died, got scared of the dark and broke the gate of death to get out. That's why the dead keep waking up.",
});
