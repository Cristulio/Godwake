import { describe, it, expect } from 'vitest';
import { createDiceRoller } from '../dice';
import { getItem } from '../../content/items';
import { listClasses } from '../../content/classes';
import { createCharacter } from '../character/initialize';
import { presetCreationInput } from '../character/defaultCharacter';
import { equipDenialReason } from '../character/equip';
import { dimReason } from '../../components/inventory/affixRelevance';
import type { Armor, Weapon } from '../../schemas/item';
import {
  rollItem,
  eligibleAffixes,
  rolledItemName,
  rolledItemCost,
  depthEnhanceCap,
} from './rollItem';

describe('rollItem', () => {
  it('never rolls gear the class hero cannot put on', () => {
    for (const cls of listClasses().filter((c) => c.preset)) {
      const hero = createCharacter({ id: cls.id, ...presetCreationInput(cls.id) });
      const rolledIds = new Set<string>();
      for (let i = 0; i < 400; i++) {
        const kind = i % 2 ? 'weapon' : 'armor';
        const ref = rollItem(createDiceRoller(`fit-${cls.id}-${i}`), { rarity: 'white', classId: cls.id, kind, depth: (i % 14) + 1 });
        rolledIds.add(ref.itemId);
      }
      const denied = [...rolledIds].filter((id) => equipDenialReason(hero, id));
      expect(denied, cls.id).toEqual([]);
    }
  });

  it('is deterministic for a given seed', () => {
    const a = rollItem(createDiceRoller('seed-1'), { rarity: 'blue', classId: 'fighter' });
    const b = rollItem(createDiceRoller('seed-1'), { rarity: 'blue', classId: 'fighter' });
    expect(a).toEqual(b);
  });

  it('rolls the affix count for each rarity (white 0, green 1, blue 2, purple 3)', () => {
    const white = rollItem(createDiceRoller('w'), { rarity: 'white', classId: 'fighter' });
    const green = rollItem(createDiceRoller('g'), { rarity: 'green', classId: 'fighter' });
    const blue = rollItem(createDiceRoller('b'), { rarity: 'blue', classId: 'fighter' });
    expect(white.rolled?.affixes).toHaveLength(0);
    expect(green.rolled?.affixes).toHaveLength(1);
    expect(blue.rolled?.affixes).toHaveLength(2);
    // Purple rolls EXACTLY 3 (no longer 3-or-4) — items gave too many bonuses.
    for (const seed of ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8']) {
      const purple = rollItem(createDiceRoller(seed), { rarity: 'purple', classId: 'fighter' });
      expect(purple.rolled?.affixes).toHaveLength(3);
    }
  });

  it('never rolls duplicate affixes', () => {
    for (let i = 0; i < 50; i++) {
      const ref = rollItem(createDiceRoller(`dup-${i}`), { rarity: 'purple', classId: 'barbarian' });
      const ids = ref.rolled!.affixes;
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('rolls only class-legal bases', () => {
    // A Wizard is barred from martial weapons and from real armour; its only
    // legal "armour" bases are robes (body slot) and orbs (off-hand caster
    // focus), so forcing armour yields one of those (not a fallback weapon), and
    // forcing a weapon stays simple-only.
    for (let i = 0; i < 40; i++) {
      const armorRef = rollItem(createDiceRoller(`wiz-armor-${i}`), {
        rarity: 'green',
        classId: 'wizard',
        kind: 'armor',
      });
      const armorBase = getItem(armorRef.itemId);
      expect(armorBase.kind).toBe('armor');
      if (armorBase.kind === 'armor') expect(['robe', 'orb']).toContain(armorBase.category);

      const weaponRef = rollItem(createDiceRoller(`wiz-weapon-${i}`), {
        rarity: 'green',
        classId: 'wizard',
        kind: 'weapon',
      });
      const weaponBase = getItem(weaponRef.itemId);
      expect(weaponBase.kind).toBe('weapon');
      if (weaponBase.kind === 'weapon') expect(weaponBase.category).toBe('simple');
    }
  });

  it('itemId always equals the rolled baseId', () => {
    const ref = rollItem(createDiceRoller('x'), { rarity: 'blue', classId: 'ranger' });
    expect(ref.itemId).toBe(ref.rolled?.baseId);
  });
});

describe('eligibleAffixes — class gating', () => {
  it('keeps class-flavoured affixes off the wrong class', () => {
    const fighterWeapon = eligibleAffixes('weapon', 'fighter').map((a) => a.id);
    expect(fighterWeapon).not.toContain('furious'); // barbarian-only
    expect(fighterWeapon).not.toContain('quarry'); // ranger-only
    expect(fighterWeapon).not.toContain('shadowed'); // rogue-only
    expect(fighterWeapon).toContain('keen'); // generic

    expect(eligibleAffixes('weapon', 'barbarian').map((a) => a.id)).toContain('furious');
    expect(eligibleAffixes('weapon', 'ranger').map((a) => a.id)).toContain('quarry');
    expect(eligibleAffixes('weapon', 'rogue').map((a) => a.id)).toContain('shadowed');
    expect(eligibleAffixes('weapon', 'fighter').map((a) => a.id)).toContain('relentless');
  });

  it('gates caster affixes to the casters', () => {
    // The utility pair (DC / slots) rides any slot, accessories included; the
    // spell-offense trio is caster-gear-only, so accessories never carry it.
    const wizardAccessory = eligibleAffixes('accessory', 'wizard').map((a) => a.id);
    expect(wizardAccessory).toEqual(expect.arrayContaining(['arcane', 'runic']));
    expect(wizardAccessory).not.toContain('archmage');
    expect(wizardAccessory).not.toContain('lucid');
    expect(wizardAccessory).not.toContain('soulthirst');
    // No martial class rolls any of them — Diablo-style off-class drops only.
    for (const classId of ['fighter', 'rogue', 'barbarian', 'ranger'] as const) {
      const ids = eligibleAffixes('accessory', classId).map((a) => a.id);
      expect(ids).not.toContain('arcane');
      expect(ids).not.toContain('runic');
    }
  });

  it('offers spell DC and slots to every class that gets something from them', () => {
    const offered = (id: string) =>
      listClasses().map((c) => c.id).filter((c) => eligibleAffixes('accessory', c).some((a) => a.id === id)).sort();
    expect(offered('arcane')).toEqual(['bard', 'druid', 'wizard']);
    expect(offered('runic')).toEqual(['bard', 'druid', 'paladin', 'wizard']);
  });

  it('never offers a wizard an accessory bonus that only helps weapon attacks', () => {
    const wizard = createCharacter({ id: 'w', ...presetCreationInput('wizard') });
    const dimmed = eligibleAffixes('accessory', 'wizard').filter((a) => dimReason(a.modifiers, wizard));
    expect(dimmed.map((a) => a.id)).toEqual([]);
    for (const id of ['savage', 'unerring', 'leeching']) {
      for (const classId of ['fighter', 'druid', 'bard', 'paladin'] as const) {
        expect(eligibleAffixes('accessory', classId).map((a) => a.id)).toContain(id);
      }
    }
  });

  it('offers an affix only to classes that can use it', () => {
    // No druid spell rolls to hit.
    expect(eligibleAffixes('armor', 'druid').map((a) => a.id)).not.toContain('lucid');
    for (const cls of listClasses()) {
      const learnsTwoWeapons = JSON.stringify(cls).includes('"dual-wielder"');
      const offered = eligibleAffixes('accessory', cls.id).some((a) => a.id === 'paired');
      expect(offered, cls.id).toBe(learnsTwoWeapons);
    }
  });

  it('gates the spell-offense trio to caster bases — never ordinary arms', () => {
    const lute = getItem('war-lute') as Weapon;
    const dagger = getItem('dagger') as Weapon;
    const orb = getItem('crystal-orb') as Armor;
    const robe = getItem('silk-robe') as Armor;
    const plate = getItem('plate-armor') as Armor;

    // The bard's War Lute (casterWeapon) carries the trio; an ordinary arm never does.
    const onLute = eligibleAffixes('weapon', 'bard', lute).map((a) => a.id);
    expect(onLute).toEqual(expect.arrayContaining(['archmage', 'lucid', 'soulthirst']));
    const onDagger = eligibleAffixes('weapon', 'bard', dagger).map((a) => a.id);
    expect(onDagger).not.toContain('archmage');
    expect(onDagger).not.toContain('lucid');
    expect(onDagger).not.toContain('soulthirst');

    // Orbs and robes carry it; real armour never does.
    for (const classId of ['wizard', 'druid', 'bard'] as const) {
      expect(eligibleAffixes('armor', classId, orb).map((a) => a.id)).toContain('soulthirst');
    }
    expect(eligibleAffixes('armor', 'wizard', robe).map((a) => a.id)).toContain('soulthirst');
    expect(eligibleAffixes('armor', 'fighter', plate).map((a) => a.id)).not.toContain(
      'soulthirst',
    );

    // Martial classGate seals the kind-level view too.
    for (const classId of ['fighter', 'rogue', 'barbarian', 'ranger', 'monk', 'paladin'] as const) {
      expect(eligibleAffixes('weapon', classId).map((a) => a.id)).not.toContain('soulthirst');
    }
  });

  it('never rolls soulthirst onto an ordinary weapon, even at purple', () => {
    const roller = createDiceRoller('soulthirst-pool-seed');
    for (let i = 0; i < 60; i++) {
      const ref = rollItem(roller, { rarity: 'purple', classId: 'bard', kind: 'weapon' });
      if (ref.rolled?.affixes.includes('soulthirst')) {
        expect(ref.itemId).toBe('war-lute');
      }
    }
    for (let i = 0; i < 60; i++) {
      const ref = rollItem(roller, { rarity: 'purple', classId: 'fighter', kind: 'weapon' });
      expect(ref.rolled?.affixes ?? []).not.toContain('soulthirst');
    }
  });

  it('lets every class roll the new generic armour resists', () => {
    const armorAffixes = eligibleAffixes('armor', 'fighter').map((a) => a.id);
    expect(armorAffixes).toEqual(
      expect.arrayContaining(['graveward', 'antivenom', 'warded-mind', 'stalwart', 'pristine']),
    );
  });

  it('splits affixes by base kind', () => {
    const weaponAffixes = eligibleAffixes('weapon', 'fighter').map((a) => a.id);
    const armorAffixes = eligibleAffixes('armor', 'fighter').map((a) => a.id);
    expect(weaponAffixes).toContain('cruel');
    expect(weaponAffixes).not.toContain('warded');
    expect(armorAffixes).toContain('warded');
    expect(armorAffixes).not.toContain('cruel');
  });
});

describe('rolledItemName', () => {
  it('weaves prefix and suffix around the base name', () => {
    expect(rolledItemName('Longsword', ['keen', 'mending'])).toBe('Keen Longsword of Mending');
    expect(rolledItemName('Longsword', ['keen'])).toBe('Keen Longsword');
    expect(rolledItemName('Longsword', ['mending'])).toBe('Longsword of Mending');
    expect(rolledItemName('Longsword', [])).toBe('Longsword');
  });

  it('leads the name with the +N enhancement', () => {
    expect(rolledItemName('Longsword', ['keen'], 2)).toBe('+2 Keen Longsword');
    expect(rolledItemName('Longsword', [], 3)).toBe('+3 Longsword');
    expect(rolledItemName('Longsword', ['keen'], 0)).toBe('Keen Longsword');
  });
});

describe('enhancement (+N) axis', () => {
  const RARITIES = ['white', 'green', 'blue', 'purple'] as const;

  it('is gated by DEPTH, not rarity — every rarity (incl. white) reaches +3 at a deep chapter', () => {
    // depthEnhanceCap(6) = 3. A white now carries the SAME +N ceiling as a purple:
    // enhancement is its own power axis, decoupled from rarity.
    const reachesPlus3 = (rarity: (typeof RARITIES)[number]) => {
      for (let i = 0; i < 150; i++) {
        const ref = rollItem(createDiceRoller(`enh3-${rarity}-${i}`), {
          rarity,
          classId: 'fighter',
          kind: 'weapon',
          depth: 6,
        });
        if ((ref.rolled?.enhancement ?? 0) >= 3) return true;
      }
      return false;
    };
    for (const rarity of RARITIES) expect(reachesPlus3(rarity)).toBe(true);
  });

  it('respects the DEPTH ceiling — Chapter 1 weapons never exceed +1 (any rarity)', () => {
    for (const rarity of RARITIES) {
      for (let i = 0; i < 60; i++) {
        const ref = rollItem(createDiceRoller(`ch1-${rarity}-${i}`), {
          rarity,
          classId: 'fighter',
          kind: 'weapon',
          depth: 1,
        });
        expect(ref.rolled?.enhancement ?? 0).toBeLessThanOrEqual(1);
      }
    }
  });

  it('scales up with depth — deep loot averages a higher +N than shallow', () => {
    const totalEnh = (depth: number) => {
      let sum = 0;
      for (let i = 0; i < 80; i++) {
        const ref = rollItem(createDiceRoller(`scale-${i}`), {
          rarity: 'purple',
          classId: 'fighter',
          kind: 'weapon',
          depth,
        });
        sum += ref.rolled?.enhancement ?? 0;
      }
      return sum;
    };
    expect(totalEnh(6)).toBeGreaterThan(totalEnh(1));
  });

  it('caps the base game (Ch1-11) at +3, with NG+ ToB chapters climbing to +4/+5', () => {
    // Exact +N ceiling per chapter. The base game tops out at +3; only the NG+
    // Throne-of-the Slain God chapters (Ch12-14, reachable only in a New Game+ run) go
    // higher, so +4 (Ch12-13) and +5 (Ch14) are NG+-exclusive.
    const expected: Record<number, number> = {
      1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 3, 7: 3, 8: 3, 9: 3, 10: 3, 11: 3, 12: 4, 13: 4, 14: 5,
    };
    for (const [ch, cap] of Object.entries(expected)) {
      expect(depthEnhanceCap(Number(ch))).toBe(cap);
    }
    for (let ch = 1; ch <= 11; ch++) expect(depthEnhanceCap(ch)).toBeLessThanOrEqual(3);
  });

  it('lets a Ch14 (NG+) item roll +5 while a Ch11 (base-game) item never exceeds +3', () => {
    const maxEnhancementAt = (depth: number) => {
      let max = 0;
      for (let i = 0; i < 200; i++) {
        const ref = rollItem(createDiceRoller(`ngplus-${depth}-${i}`), {
          rarity: 'purple',
          classId: 'fighter',
          kind: 'weapon',
          depth,
        });
        max = Math.max(max, ref.rolled?.enhancement ?? 0);
      }
      return max;
    };
    expect(maxEnhancementAt(11)).toBe(3);
    expect(maxEnhancementAt(14)).toBe(5);
  });

  it('never enhances a robe (no AC) or an accessory (pure affix carrier)', () => {
    for (let i = 0; i < 30; i++) {
      const robe = rollItem(createDiceRoller(`robe-${i}`), {
        rarity: 'purple',
        classId: 'wizard',
        kind: 'armor',
        depth: 6,
      });
      expect(robe.rolled?.enhancement ?? 0).toBe(0);
      const accessory = rollItem(createDiceRoller(`acc-${i}`), {
        rarity: 'purple',
        classId: 'fighter',
        kind: 'accessory',
        depth: 6,
      });
      expect(accessory.rolled?.enhancement ?? 0).toBe(0);
    }
  });

  it('deeper chapters surface higher base tiers more often (greatsword/greataxe)', () => {
    const bigBaseCount = (depth: number) => {
      let n = 0;
      for (let i = 0; i < 120; i++) {
        const ref = rollItem(createDiceRoller(`tier-${i}`), {
          rarity: 'green',
          classId: 'fighter',
          kind: 'weapon',
          depth,
        });
        if (ref.itemId === 'greatsword' || ref.itemId === 'greataxe') n += 1;
      }
      return n;
    };
    expect(bigBaseCount(6)).toBeGreaterThan(bigBaseCount(1));
  });
});

describe('rolledItemCost', () => {
  it('prices up with rarity and affix count', () => {
    const green = rollItem(createDiceRoller('c1'), { rarity: 'green', classId: 'fighter', kind: 'weapon' });
    const purple = rollItem(createDiceRoller('c2'), { rarity: 'purple', classId: 'fighter', kind: 'weapon' });
    expect(rolledItemCost(purple)).toBeGreaterThan(rolledItemCost(green));
  });

  it('prices by POWER, not D&D materials: a plain ref ignores its base.cost', () => {
    // Two bases with different D&D costs price identically when both are plain —
    // power, not realism, drives the bag. (Guards the gameplay-over-purity rewrite.)
    const longsword = rolledItemCost({ itemId: 'longsword' });
    const greatsword = rolledItemCost({ itemId: 'greatsword' });
    expect(longsword).toBe(greatsword);
    expect(getItem('longsword').cost).not.toBe(getItem('greatsword').cost);
    expect(longsword).not.toBe(getItem('longsword').cost);
  });

  it('prices up with the +N enhancement (the deep-loot gold sink)', () => {
    const mk = (enhancement: number) => ({
      itemId: 'longsword',
      rolled: { baseId: 'longsword', rarity: 'blue' as const, affixes: [], enhancement, name: 'x' },
    });
    expect(rolledItemCost(mk(2))).toBeGreaterThan(rolledItemCost(mk(0)));
    expect(rolledItemCost(mk(3))).toBeGreaterThan(rolledItemCost(mk(2)));
  });
});
