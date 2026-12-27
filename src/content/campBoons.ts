import type { Character } from '../types/character';
import { combatLean } from '../engine/character/combatLean';

export type CampBoonTier = 1 | 2 | 3 | 4 | 5 | 6;

export interface CampBoon {
  id: string;
  tier: CampBoonTier;
  name: string;
  description: string;
  flavor: string;
}

const ALL_BOONS: CampBoon[] = [
  // Tier 1 — Ch1 → Ch2 seam. Soft the attrition wall.
  {
    id: 'vigor-of-the-road',
    tier: 1,
    name: 'Road Legs',
    description: '+5% max HP, at least +1. You get those HP now, too.',
    flavor: 'Three days of walking. Your legs have stopped complaining.',
  },
  {
    id: 'eye-of-the-hawk',
    tier: 1,
    name: "Hawk's Eye",
    description: '+1 to hit with weapons for the rest of the run.',
    flavor: 'You watch one star until everything else goes away.',
  },
  {
    // Caster-side parallel to Eye of the Hawk (offered to the full casters).
    // Their spells save-for-half, auto-hit, or roll SPELL attacks, so +1
    // weapon-attack is dead; the matched-power swap is +1 to spell attacks.
    id: 'eye-of-the-mind',
    tier: 1,
    name: "Mind's Eye",
    description: '+1 to hit with spells for the rest of the run.',
    flavor: 'You draw a glyph in your head and hold it still all night.',
  },
  {
    id: 'stillness-of-the-mind',
    tier: 1,
    name: 'Quiet Mind',
    description: '+1 to Wisdom saves for the rest of the run.',
    flavor: "There's a name you think of when the dark gets loud.",
  },

  // Tier 2 — Ch2 → Ch3 seam.
  {
    id: 'steel-of-the-brave',
    tier: 2,
    name: 'Steady Shield',
    description: '+1 AC for the rest of the run.',
    flavor: "You practice against your own shadow by the fire. It's good.",
  },
  {
    id: 'surge-of-the-storm',
    tier: 2,
    name: 'Storm Surge',
    description:
      '+1 to your spell save DC for the rest of the run: your spells are harder to resist.',
    flavor: "Your hair stands up. There isn't a cloud in the sky.",
  },
  {
    id: 'might-of-the-mountain',
    tier: 2,
    name: "Mountain's Might",
    description: '+1 damage on every weapon hit for the rest of the run.',
    flavor: 'You spent the evening splitting logs. With one hand.',
  },
  {
    id: 'patience-of-ilmater',
    tier: 2,
    name: "Atlas's Bandage",
    description: 'One more time this run, a killing blow leaves you at 1 HP.',
    flavor: 'A bandage with a red knot, blessed in a bowl of rainwater.',
  },

  // Tier 3 — Ch3 → Ch4 seam. The Deepdark and the final boss.
  {
    id: 'mantle-of-the-slain',
    tier: 3,
    name: 'Mantle of Names',
    description: '+1 max HP for each level you have now. You get those HP now, too.',
    flavor: 'You say the names of the dead you carry. It takes a while.',
  },
  {
    id: 'blade-of-the-vow',
    tier: 3,
    name: 'Blade Vow',
    description:
      'Up to 3 times per fight, reroll your lowest weapon die and keep the better result.',
    flavor: 'You whisper a promise to your blade. Good thing nobody can hear you.',
  },
  {
    // Caster-side parallel. A casting hand rarely rolls weapon damage, so
    // Blade of the Vow's reroll budget never fires. Match-power alternative:
    // +1 spell damage on every spell that deals damage.
    id: 'vow-of-the-tome',
    tier: 3,
    name: 'Tome Vow',
    description: '+1 damage on every damaging spell for the rest of the run.',
    flavor: 'You whisper a promise into an open book. The page turns by itself.',
  },
  {
    id: 'eyes-of-the-lich',
    tier: 3,
    name: "Lich's Eyes",
    description:
      '+1 to hit with weapons for the rest of the run, and your crits start one number earlier: 19-20 instead of only 20.',
    flavor: 'For a moment you see as the dead do. The living are full of holes.',
  },
  {
    // Caster-side parallel to Eyes of the Lich. Weapon attack bonus / physical
    // crit range are dead in a casting hand. Match-power swap: +1 spell attack
    // bonus + widen spell-attack crit range.
    id: 'gaze-of-the-lich',
    tier: 3,
    name: "Lich's Gaze",
    description:
      '+1 to hit with spells for the rest of the run, and your spell crits start one number earlier: 19-20 instead of only 20.',
    flavor: "You haven't blinked in an hour. It's starting to help.",
  },

  // Tier 4: camps 4, 7, 10 and 13. Each late tier comes round again, and a boon taken twice counts twice.
  {
    id: 'callused-hands',
    tier: 4,
    name: 'Callused Hands',
    description: '+1 damage on every weapon hit for the rest of the run.',
    flavor: "You can't remember when it stopped feeling heavy.",
  },
  {
    // Counted once per cast, where Callused Hands counts on every strike of an Attack.
    id: 'ember-ink',
    tier: 4,
    name: 'Ember Ink',
    description: '+3 damage on every damaging spell for the rest of the run.',
    flavor: 'You mix ash from the fire into your ink. The page gets warm.',
  },
  {
    id: 'scar-tissue',
    tier: 4,
    name: 'Scar Tissue',
    description: '+1 max HP for each level you have now. You get those HP now, too.',
    flavor: 'You count them by the fire. You stop when you get to your elbow.',
  },
  {
    id: 'pot-of-coals',
    tier: 4,
    name: 'Pot of Coals',
    description: 'Heal 10% of your max HP at the start of each fight, for the rest of the run.',
    flavor: 'You carry a bit of the camp with you. It smells like soup.',
  },

  // Tier 5: camps 5, 8 and 11.
  {
    id: 'butchers-eye',
    tier: 5,
    name: "Butcher's Eye",
    description:
      'Your crits start one number earlier for the rest of the run: 19-20 instead of only 20.',
    flavor: 'An old butcher showed you where everything comes apart.',
  },
  {
    id: 'louder-word',
    tier: 5,
    name: 'Louder Word',
    description:
      '+1 to your spell save DC and +2 damage on every damaging spell for the rest of the run.',
    flavor: 'You say it to the trees first. A few of them lean back.',
  },
  {
    id: 'second-shirt',
    tier: 5,
    name: 'Second Shirt',
    description: 'Every hit you take does 1 less damage, for the rest of the run.',
    flavor: "Chain mail under the wool. You'll sweat, but you'll be around to complain.",
  },
  {
    id: 'knotted-string',
    tier: 5,
    name: 'Knotted String',
    description: '+2 to every save for the rest of the run.',
    flavor: "One knot for each time you should have died. It's getting long.",
  },

  // Tier 6: camps 6, 9 and 12.
  {
    id: 'cut-straps',
    tier: 6,
    name: 'Cut Straps',
    description: '+3 damage on every weapon hit and -1 AC for the rest of the run.',
    flavor: 'You cut the straps off your shoulder guard. It was slowing you down.',
  },
  {
    id: 'candle-at-both-ends',
    tier: 6,
    name: 'Candle at Both Ends',
    description: '+8 damage on every damaging spell and -1 AC for the rest of the run.',
    flavor: 'You read until dawn. The fire leans toward you now.',
  },
  {
    id: 'heavy-cloak',
    tier: 6,
    name: 'Heavy Cloak',
    description: 'Every hit you take does 2 less damage, but you get -2 to every save, for the rest of the run.',
    flavor: 'Nothing gets through it. That includes warnings.',
  },
  {
    id: 'red-thread',
    tier: 6,
    name: 'Red Thread',
    description: 'One more time this run, a killing blow leaves you at 1 HP.',
    flavor: 'You tie one end to your wrist and the other to the fire.',
  },
];

const BY_ID: Record<string, CampBoon> = Object.fromEntries(
  ALL_BOONS.map((b) => [b.id, b]),
);

export function getCampBoon(id: string): CampBoon {
  const b = BY_ID[id];
  if (!b) throw new Error(`Unknown camp boon: ${id}`);
  return b;
}

export function listCampBoons(): CampBoon[] {
  return ALL_BOONS.slice();
}

/**
 * The boon tier of a run's nth camp. The first three camps have their own tier;
 * from the fourth on, tiers 4 to 6 take turns to the end of the run.
 */
export function campBoonTier(camp: number): CampBoonTier {
  return (camp <= 3 ? camp : 4 + ((camp - 4) % 3)) as CampBoonTier;
}

/**
 * The three boons offered at the given camp tier. Weapon-keyed slots swap to
 * spell-keyed equivalents for lean-caster souls (combatLean — class +
 * subclass at offer time, not the blunt full-caster list: a Valor bard or
 * Moon druid keeps the weapon lever, a Radiant paladin gets the spell one).
 * Tier 3 swaps both the middle slot (blade/vow) and the last slot (eyes/gaze
 * of the lich). Power is matched 1:1 — each caster variant grants an
 * equivalent magnitude lever.
 */
export function boonsForCampTier(
  tier: CampBoonTier,
  c: Pick<Character, 'classId' | 'subclassId'>,
): CampBoon[] {
  const caster = combatLean(c) === 'caster';
  if (tier === 1) {
    const middle = caster
      ? getCampBoon('eye-of-the-mind')
      : getCampBoon('eye-of-the-hawk');
    return [
      getCampBoon('vigor-of-the-road'),
      middle,
      getCampBoon('stillness-of-the-mind'),
    ];
  }
  if (tier === 2) {
    const middle = caster
      ? getCampBoon('surge-of-the-storm')
      : getCampBoon('might-of-the-mountain');
    return [
      getCampBoon('steel-of-the-brave'),
      middle,
      getCampBoon('patience-of-ilmater'),
    ];
  }
  if (tier === 4) {
    return [getCampBoon(caster ? 'ember-ink' : 'callused-hands'), getCampBoon('scar-tissue'), getCampBoon('pot-of-coals')];
  }
  if (tier === 5) {
    return [getCampBoon(caster ? 'louder-word' : 'butchers-eye'), getCampBoon('second-shirt'), getCampBoon('knotted-string')];
  }
  if (tier === 6) {
    return [getCampBoon(caster ? 'candle-at-both-ends' : 'cut-straps'), getCampBoon('heavy-cloak'), getCampBoon('red-thread')];
  }
  const middle = caster
    ? getCampBoon('vow-of-the-tome')
    : getCampBoon('blade-of-the-vow');
  const last = caster
    ? getCampBoon('gaze-of-the-lich')
    : getCampBoon('eyes-of-the-lich');
  return [
    getCampBoon('mantle-of-the-slain'),
    middle,
    last,
  ];
}
