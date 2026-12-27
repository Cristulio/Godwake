import { MonsterSchema, type Monster } from '../../schemas/monster';

// The summon comes before the rays: the picker takes the first special that is ready.
export const HOLLOW_GAZE: Monster = MonsterSchema.parse({
  id: 'hollow-gaze',
  name: 'The Hollow Gaze',
  cr: '5',
  size: 'large',
  creatureType: 'aberration',
  ac: 16,
  maxHp: 77,
  speed: 0,
  abilityScores: { str: 10, dex: 14, con: 16, int: 17, wis: 18, cha: 16 },
  passivePerception: 18,
  resistances: ['psychic'],
  actions: [
    {
      kind: 'paralyze',
      name: 'Stilling Ray',
      saveDC: 13,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'summon',
      name: 'Shed an Eye',
      summonDefId: 'witness-mote',
      count: 1,
      maxActive: 2,
      cooldownRounds: 3,
    },
    {
      kind: 'debuff',
      name: 'Fear Ray',
      condition: 'frightened',
      saveDC: 13,
      saveAbility: 'wis',
      durationRounds: 2,
    },
    {
      kind: 'debuff',
      name: 'Withering Ray',
      condition: 'weakened',
      saveDC: 13,
      saveAbility: 'con',
      amount: 3,
      durationRounds: 2,
    },
    {
      kind: 'debuff',
      name: 'Dazzling Ray',
      condition: 'blinded',
      saveDC: 13,
      saveAbility: 'dex',
      durationRounds: 2,
    },
    {
      kind: 'attack',
      name: 'Baleful Eye',
      attackBonus: 8,
      damage: '2d8+5',
      damageType: 'psychic',
      range: [60, 120],
    },
  ],
  flavorText:
    'A blind eye as big as a millstone, with a different ray on every stalk. It sheds smaller eyes to do its seeing.',
});
