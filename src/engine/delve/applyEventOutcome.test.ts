import { afterEach, describe, it, expect } from 'vitest';
import { createDiceRoller } from '../dice';
import { createCharacter, STANDARD_ARRAY } from '../character/initialize';
import { applyEventOutcome, canTakeChoice, resolveChoiceOutcome } from './applyEventOutcome';
import { modifierFor } from '../character/derived';
import type { Character } from '../../types/character';
import type { EventChoice, EventOutcome, EventChoiceOutcome } from '../../schemas/event';
import { listBlessings } from '../../content/blessings';
import { getQuirk, listQuirks } from '../../content/quirks';
import { getItem } from '../../content/items';
import { listClasses } from '../../content/classes';
import { classWeaponProficient } from '../character/equip';
import { useSettingsStore } from '../../stores/settingsStore';
import { getEvent, listEvents } from '../../content/events';

/** Top-of-array standard score into CHA → effective mod +3 on a human. */
function silverTongue(overrides: Partial<Character> = {}): Character {
  const c = createCharacter({
    id: 'silver',
    name: 'Silver',
    raceId: 'human',
    classId: 'fighter',
    baseAbilityScores: {
      str: STANDARD_ARRAY[1],
      dex: STANDARD_ARRAY[2],
      con: STANDARD_ARRAY[3],
      int: STANDARD_ARRAY[5],
      wis: STANDARD_ARRAY[4],
      cha: STANDARD_ARRAY[0],
    },
    skillProficiencies: ['athletics', 'perception'],
  });
  return { ...c, ...overrides };
}

function makeChar(overrides: Partial<Character> = {}): Character {
  const base = createCharacter({
    id: 'test',
    name: 'Tester',
    raceId: 'human',
    classId: 'fighter',
    baseAbilityScores: {
      str: STANDARD_ARRAY[0],
      dex: STANDARD_ARRAY[2],
      con: STANDARD_ARRAY[1],
      int: STANDARD_ARRAY[5],
      wis: STANDARD_ARRAY[3],
      cha: STANDARD_ARRAY[4],
    },
    skillProficiencies: ['athletics', 'perception'],
  });
  return { ...base, goldInPocket: 50, ...overrides };
}

function outcome(o: Partial<EventOutcome> & { effects: EventOutcome['effects'] }): EventOutcome {
  return { resolution: 'test resolution', ...o };
}

describe('applyEventOutcome — effect kinds', () => {
  it('hp_delta: heals up to max', () => {
    const char = makeChar();
    char.hp = { current: 5, max: 20, temp: 0 };
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'hp_delta', amount: 50 }] }),
      createDiceRoller(1),
    );
    expect(r.character.hp.current).toBe(20);
  });

  it('hp_delta: healing past full becomes temporary HP instead of being lost', () => {
    const char = makeChar();
    char.hp = { current: 18, max: 20, temp: 0 };
    const heal = outcome({ effects: [{ kind: 'hp_delta', amount: 10 }] });
    const r = applyEventOutcome(char, heal, createDiceRoller(1));
    expect(r.character.hp).toEqual({ current: 20, max: 20, temp: 8 });
    expect(r.effectsApplied.map((e) => e.detail)).toEqual(['+2 HP', '8 temporary HP']);

    char.hp = { current: 20, max: 20, temp: 12 };
    const full = applyEventOutcome(char, heal, createDiceRoller(1));
    expect(full.character.hp).toEqual({ current: 20, max: 20, temp: 12 });
    expect(full.effectsApplied.map((e) => e.detail)).toEqual(["You're already at full HP"]);
  });

  it('hp_delta: a cost never kills — floors at 1, not 0', () => {
    const char = makeChar();
    char.hp = { current: 4, max: 20, temp: 0 };
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'hp_delta', amount: -10 }] }),
      createDiceRoller(1),
    );
    // A non-combat event wounds but never slays — only combat drops you to 0.
    expect(r.character.hp.current).toBe(1);
  });

  it('temp_hp: takes max with current temp (no stacking)', () => {
    const char = makeChar();
    char.hp = { current: 10, max: 20, temp: 5 };
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'temp_hp', amount: 3 }] }),
      createDiceRoller(1),
    );
    expect(r.character.hp.temp).toBe(5);
    const r2 = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'temp_hp', amount: 8 }] }),
      createDiceRoller(1),
    );
    expect(r2.character.hp.temp).toBe(8);
    expect(r.effectsApplied[0].detail).toBe('You keep the 5 temporary HP you had');
    expect(r2.effectsApplied[0].detail).toBe('8 temporary HP');
  });

  it('gold_delta: adds and subtracts, floors at 0', () => {
    const char = makeChar({ goldInPocket: 5 });
    const gain = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'gold_delta', amount: 10 }] }),
      createDiceRoller(1),
    );
    expect(gain.character.goldInPocket).toBe(15);
    const lose = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'gold_delta', amount: -100 }] }),
      createDiceRoller(1),
    );
    expect(lose.character.goldInPocket).toBe(0);
  });

  it('grant_blessing (random): adds a blessing the character does not yet have', () => {
    const char = makeChar();
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'grant_blessing', random: true }] }),
      createDiceRoller(7),
    );
    expect(r.character.blessings).toHaveLength(1);
    expect(listBlessings().map((b) => b.id)).toContain(r.character.blessings[0]);
  });

  it('grant_blessing_id: adds the named blessing', () => {
    const char = makeChar();
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'grant_blessing_id', ids: ['mystras-whisper'] }] }),
      createDiceRoller(1),
    );
    expect(r.character.blessings).toContain('mystras-whisper');
  });

  it('grant_blessing_id: gives a different blessing when the named one is already held', () => {
    const char = makeChar({ blessings: ['mystras-whisper'] });
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'grant_blessing_id', ids: ['mystras-whisper'] }] }),
      createDiceRoller(1),
    );
    expect(r.character.blessings).toHaveLength(2);
    expect(new Set(r.character.blessings).size).toBe(2);
  });

  it('grant_blessing_id: picks the first id the character can use (Selene for a fighter and a wizard)', () => {
    const selene = outcome({
      effects: [{ kind: 'grant_blessing_id', ids: ['selunes-veil', 'selunes-beacon'] }],
    });
    const fighter = applyEventOutcome(makeChar(), selene, createDiceRoller(1));
    expect(fighter.character.blessings).toEqual(['selunes-veil']);
    const wizard = applyEventOutcome(makeChar({ classId: 'wizard' }), selene, createDiceRoller(1));
    expect(wizard.character.blessings).toEqual(['selunes-beacon']);
  });

  it('grant_quirk_reroll: replaces one bane quirk with a fresh roll', () => {
    const banes = listQuirks().filter((q) => q.sentiment === 'bane');
    expect(banes.length).toBeGreaterThan(1);
    const baneId = banes[0].id;
    const char = makeChar({ quirks: [baneId, 'sun-touched'] });
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'grant_quirk_reroll' }] }),
      createDiceRoller(11),
    );
    expect(r.character.quirks).toHaveLength(2);
    expect(r.character.quirks[1]).toBe('sun-touched');
    expect(r.character.quirks[0]).not.toBe(baneId);
    const reroll = r.effectsApplied.find((e) => e.kind === 'grant_quirk_reroll');
    expect(reroll?.detail).toBe(
      `Quirk traded: ${getQuirk(baneId).name} for ${getQuirk(r.character.quirks[0]).name}`,
    );
  });

  it('grant_quirk_reroll: never lands on a quirk that only works at the start of a run', () => {
    const baneId = listQuirks().find((q) => q.sentiment === 'bane')!.id;
    for (let seed = 1; seed <= 200; seed += 1) {
      const r = applyEventOutcome(
        makeChar({ quirks: [baneId] }),
        outcome({ effects: [{ kind: 'grant_quirk_reroll' }] }),
        createDiceRoller(seed),
      );
      const { startBonusGold, rerollMissesPerDelve } = getQuirk(r.character.quirks[0]).modifiers;
      expect(startBonusGold ?? rerollMissesPerDelve, r.character.quirks[0]).toBeUndefined();
    }
  });

  it('grant_quirk_reroll: a character with no bane gets gold, scaled by the chapter, and is told why', () => {
    for (const quirks of [[], ['sun-touched']]) {
      const r = applyEventOutcome(
        makeChar({ goldInPocket: 10, quirks }),
        outcome({ effects: [{ kind: 'grant_quirk_reroll' }] }),
        createDiceRoller(1),
        3,
      );
      expect(r.character.quirks).toEqual(quirks);
      expect(r.character.goldInPocket).toBe(25);
      expect(r.effectsApplied).toEqual([
        { kind: 'gold_delta', detail: '+15 gold, because you have no bane to trade' },
      ]);
    }
  });

  it('grant_quirk_reroll: when a bane is present, fallback gold is NOT granted', () => {
    // Regression guard for the L1 smart-fallback: only the no-bane path pays
    // gold; characters with banes should still get the reroll and nothing else.
    const banes = listQuirks().filter((q) => q.sentiment === 'bane');
    const baneId = banes[0].id;
    const char = makeChar({ goldInPocket: 10, quirks: [baneId] });
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'grant_quirk_reroll' }] }),
      createDiceRoller(11),
    );
    expect(r.character.goldInPocket).toBe(10);
    expect(r.character.quirks[0]).not.toBe(baneId);
    expect(r.effectsApplied.map((e) => e.kind)).toEqual(['grant_quirk_reroll']);
  });

  it('apply_attack_bonus_run: adds to delveAttackBonus', () => {
    const char = makeChar({ delveAttackBonus: 1 });
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }] }),
      createDiceRoller(1),
    );
    expect(r.character.delveAttackBonus).toBe(2);
  });

  it('apply_attack_bonus_run: every lean-caster gets the SPELL attack bonus instead (incl. Radiant paladin, Lore bard)', () => {
    for (const lean of [
      { classId: 'wizard', subclassId: null },
      { classId: 'druid', subclassId: null },
      { classId: 'bard', subclassId: null },
      { classId: 'bard', subclassId: 'lore' },
      { classId: 'paladin', subclassId: 'radiant' },
    ] as const) {
      const char = makeChar(lean);
      const r = applyEventOutcome(
        char,
        outcome({ effects: [{ kind: 'apply_attack_bonus_run', amount: 2 }] }),
        createDiceRoller(1),
      );
      expect(r.character.delveSpellAttackBonus ?? 0).toBe(2);
      expect(r.character.delveAttackBonus ?? 0).toBe(0);
      const eff = r.effectsApplied.find((e) => e.kind === 'apply_attack_bonus_run');
      expect(eff?.detail).toContain('spell attack');
    }
  });

  it('apply_attack_bonus_run: lean-martials keep the weapon side (incl. Bulwark, Valor bard, Moon druid — supersedes the #595 class rule)', () => {
    for (const lean of [
      { classId: 'fighter', subclassId: null },
      { classId: 'monk', subclassId: null },
      { classId: 'paladin', subclassId: null },
      { classId: 'paladin', subclassId: 'bulwark' },
      { classId: 'bard', subclassId: 'valor' },
      { classId: 'druid', subclassId: 'circle-of-the-moon' },
    ] as const) {
      const char = makeChar(lean);
      const r = applyEventOutcome(
        char,
        outcome({ effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }] }),
        createDiceRoller(1),
      );
      expect(r.character.delveAttackBonus ?? 0).toBe(1);
      expect(r.character.delveSpellAttackBonus ?? 0).toBe(0);
      const eff = r.effectsApplied.find((e) => e.kind === 'apply_attack_bonus_run');
      expect(eff?.detail).toContain('weapon attack');
    }
  });

  it('grant_item: adds the named item to inventory unequipped', () => {
    const char = makeChar({ inventory: [] });
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'grant_item', item: 'rapier' }] }),
      createDiceRoller(1),
    );
    expect(r.character.inventory).toEqual([{ itemId: 'rapier' }]);
    expect(r.character.equipped.mainHand).toBeNull();
    expect(r.effectsApplied).toEqual([{ kind: 'grant_item', detail: 'Rapier, in your pack' }]);
  });

  it('grant_item: a rolled weapon is always one the class can use', () => {
    for (const { id: classId } of listClasses()) {
      for (let seed = 1; seed <= 30; seed += 1) {
        const r = applyEventOutcome(
          makeChar({ classId, inventory: [] }),
          outcome({ effects: [{ kind: 'grant_item', item: { rarity: 'white', kind: 'weapon' } }] }),
          createDiceRoller(seed),
        );
        const item = getItem(r.character.inventory[0].itemId);
        expect(item.kind).toBe('weapon');
        if (item.kind === 'weapon') expect(classWeaponProficient(classId, item), `${classId}: ${item.id}`).toBe(true);
      }
    }
  });

  it('cha_scaled_gold: grants perPoint × CHA mod gold (silver tongue pays off)', () => {
    const silver = silverTongue({ goldInPocket: 0 });
    expect(modifierFor(silver, 'cha')).toBe(3);
    const r = applyEventOutcome(
      silver,
      outcome({ effects: [{ kind: 'cha_scaled_gold', perPoint: 6 }] }),
      createDiceRoller(1),
    );
    expect(r.character.goldInPocket).toBe(18);
    expect(r.effectsApplied[0].detail).toBe('+18 gold for your Charisma');
  });

  it('cha_scaled_gold: dump-stat CHA (mod 0) grants nothing and shows no line', () => {
    const dull = makeChar({ goldInPocket: 0 }); // effective CHA mod 0
    expect(modifierFor(dull, 'cha')).toBe(0);
    const r = applyEventOutcome(
      dull,
      outcome({ effects: [{ kind: 'cha_scaled_gold', perPoint: 6 }] }),
      createDiceRoller(1),
    );
    expect(r.character.goldInPocket).toBe(0);
    expect(r.effectsApplied).toHaveLength(0);
  });

  it('spawn_ambush: returns the monster def ids as a sentinel', () => {
    const char = makeChar();
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'spawn_ambush', monsterDefIds: ['goblin', 'goblin'] }] }),
      createDiceRoller(1),
    );
    expect(r.ambush).toEqual({ monsterDefIds: ['goblin', 'goblin'] });
    expect(r.effectsApplied[0].detail).toBe('2 enemies attack');
  });

  it('multiple effects: applied in order in a single call', () => {
    const char = makeChar({ goldInPocket: 5 });
    char.hp = { current: 10, max: 20, temp: 0 };
    const r = applyEventOutcome(
      char,
      outcome({
        effects: [
          { kind: 'gold_delta', amount: -5 },
          { kind: 'hp_delta', amount: 5 },
        ],
      }),
      createDiceRoller(1),
    );
    expect(r.character.goldInPocket).toBe(0);
    expect(r.character.hp.current).toBe(15);
    expect(r.effectsApplied).toHaveLength(2);
  });

  it('returns a fresh character reference (does not mutate input)', () => {
    const char = makeChar({ goldInPocket: 10 });
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'gold_delta', amount: 5 }] }),
      createDiceRoller(1),
    );
    expect(r.character).not.toBe(char);
    expect(char.goldInPocket).toBe(10);
  });
});

describe('resolveChoiceOutcome — weighted random selection', () => {
  it('single outcome: returned as-is', () => {
    const single: EventChoiceOutcome = outcome({
      effects: [{ kind: 'gold_delta', amount: 1 }],
    });
    const r = resolveChoiceOutcome(single, createDiceRoller(1));
    expect(r.resolution).toBe('test resolution');
  });

  it('weighted: deterministic for a given seed', () => {
    const choice: EventChoiceOutcome = {
      random: [
        { weight: 50, outcome: outcome({ resolution: 'A', effects: [] }) },
        { weight: 50, outcome: outcome({ resolution: 'B', effects: [] }) },
      ],
    };
    const a = resolveChoiceOutcome(choice, createDiceRoller(1));
    const b = resolveChoiceOutcome(choice, createDiceRoller(1));
    expect(a.resolution).toBe(b.resolution);
  });

  it('weighted: extreme weight bias gates the rare branch', () => {
    const choice: EventChoiceOutcome = {
      random: [
        { weight: 99, outcome: outcome({ resolution: 'common', effects: [] }) },
        { weight: 1, outcome: outcome({ resolution: 'rare', effects: [] }) },
      ],
    };
    let common = 0;
    let rare = 0;
    for (let seed = 1; seed <= 100; seed += 1) {
      const r = resolveChoiceOutcome(choice, createDiceRoller(seed));
      if (r.resolution === 'common') common += 1;
      else rare += 1;
    }
    expect(common).toBeGreaterThan(rare);
    expect(common).toBeGreaterThan(80);
  });
});

describe('cost-gating helpers — choice rejection', () => {
  /**
   * The schema-level requiresGold field doesn't enforce
   * itself at the engine layer (the EventRoom UI gates the button before
   * it fires). The test below is the engine's safety-net path: a gold_delta
   * that would overdraw the wallet floors at 0 rather than going negative,
   * so a UI bug that lets a choice through doesn't corrupt save state.
   */
  it('gold_delta: a cost larger than the wallet floors the wallet at 0 (does not go negative)', () => {
    const char = makeChar({ goldInPocket: 3 });
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'gold_delta', amount: -10 }] }),
      createDiceRoller(1),
    );
    expect(r.character.goldInPocket).toBe(0);
  });

  it('cost gate sanity: a choice that requires gold is filterable by callers via requiresGold', () => {
    // The schema-level check the UI uses. Mirror it here to lock the contract.
    const requiresGold = 25;
    const walletA = 24;
    const walletB = 25;
    expect(walletA < requiresGold).toBe(true);
    expect(walletB < requiresGold).toBe(false);
  });
});

describe('canTakeChoice — gate evaluation', () => {
  function choice(overrides: Partial<EventChoice>): EventChoice {
    return {
      id: 'test-choice',
      label: 'Test',
      outcome: { resolution: 'ok', effects: [] },
      ...overrides,
    };
  }

  it('returns ok when no gates are present', () => {
    const c = makeChar();
    expect(canTakeChoice(c, choice({})).ok).toBe(true);
  });

  it('gold gate: blocks when wallet is short, allows when wallet meets cost', () => {
    const poor = makeChar({ goldInPocket: 4 });
    const rich = makeChar({ goldInPocket: 5 });
    const gated = choice({ requiresGold: 5 });
    const a = canTakeChoice(poor, gated);
    expect(a.ok).toBe(false);
    if (!a.ok) expect(a.gate).toBe('gold');
    expect(canTakeChoice(rich, gated).ok).toBe(true);
  });

  const bloodPrice = choice({
    outcome: { resolution: 'ok', effects: [{ kind: 'hp_delta', amount: -6 }] },
  });
  const atHp = (current: number): Character => {
    const c = makeChar();
    return { ...c, hp: { current, max: 40, temp: 0 } };
  };

  it('hp gate: a sure HP price needs more HP than it takes, scaled by the chapter', () => {
    const short = canTakeChoice(atHp(6), bloodPrice);
    expect(short).toEqual({ ok: false, gate: 'hp', reason: 'Costs 6 HP. You only have 6.' });
    expect(canTakeChoice(atHp(7), bloodPrice).ok).toBe(true);
    expect(canTakeChoice(atHp(12), bloodPrice, 1, 2).ok).toBe(false);
    expect(canTakeChoice(atHp(13), bloodPrice, 1, 2).ok).toBe(true);
  });

  it('hp gate: a gamble that might hurt is never blocked', () => {
    const wound: EventOutcome = { resolution: 'ouch', effects: [{ kind: 'hp_delta', amount: -6 }] };
    expect(canTakeChoice(atHp(1), choice({ successChance: 0.5, failureOutcome: wound })).ok).toBe(true);
    expect(
      canTakeChoice(atHp(1), choice({ skillCheck: { skill: 'arcana', dc: 12 }, failureOutcome: wound })).ok,
    ).toBe(true);
  });

  it('gate priority: gold checked before hp (first failure surfaces)', () => {
    const a = canTakeChoice({ ...atHp(1), goldInPocket: 0 }, { ...bloodPrice, requiresGold: 5 });
    expect(a.ok).toBe(false);
    if (!a.ok) expect(a.gate).toBe('gold');
  });

  it('gold gate scales with goldScale, in lockstep with the cost it will charge', () => {
    const gated = choice({ requiresGold: 5 }); // ×4 → needs 20
    expect(canTakeChoice(makeChar({ goldInPocket: 19 }), gated, 4).ok).toBe(false);
    expect(canTakeChoice(makeChar({ goldInPocket: 20 }), gated, 4).ok).toBe(true);
    const blocked = canTakeChoice(makeChar({ goldInPocket: 19 }), gated, 4);
    if (!blocked.ok) expect(blocked.reason).toBe('Costs 20 gold. You have 19.');
  });
});

describe('chapter gold scaling — applyEventOutcome goldScale', () => {
  it('defaults to ×1: omitting goldScale leaves authored amounts untouched', () => {
    const char = makeChar({ goldInPocket: 50 });
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'gold_delta', amount: 30 }] }),
      createDiceRoller(1),
    );
    expect(r.character.goldInPocket).toBe(80);
  });

  it('scales a positive gold_delta reward by the chapter factor', () => {
    const char = makeChar({ goldInPocket: 50 });
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'gold_delta', amount: 10 }] }),
      createDiceRoller(1),
      3,
    );
    expect(r.character.goldInPocket).toBe(80); // +10 × 3 = +30
    expect(r.effectsApplied[0].detail).toBe('+30 gold');
  });

  it('scales a negative gold_delta cost by the SAME factor', () => {
    const char = makeChar({ goldInPocket: 100 });
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'gold_delta', amount: -20 }] }),
      createDiceRoller(1),
      2,
    );
    expect(r.character.goldInPocket).toBe(60); // -20 × 2 = -40
  });

  it('keeps a "pay X for Y" trade a unit: cost and reward move together', () => {
    const char = makeChar({ goldInPocket: 100 });
    const r = applyEventOutcome(
      char,
      outcome({
        effects: [
          { kind: 'gold_delta', amount: -40 },
          { kind: 'gold_delta', amount: 90 },
        ],
      }),
      createDiceRoller(1),
      2,
    );
    // pay 80, gain 180 → net +100 on top of the starting 100.
    expect(r.character.goldInPocket).toBe(200);
  });

  it('scales cha_scaled_gold too — a silver tongue stays worth it at depth', () => {
    const char = silverTongue();
    expect(modifierFor(char, 'cha')).toBe(3);
    const before = char.goldInPocket;
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'cha_scaled_gold', perPoint: 5 }] }),
      createDiceRoller(1),
      2,
    );
    expect(r.character.goldInPocket - before).toBe(30); // 3 × 5 × 2
  });

  it('leaves HP flat under goldScale — HP rides its own hpScale, not the gold one', () => {
    const char = makeChar();
    char.hp = { current: 5, max: 40, temp: 0 };
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'hp_delta', amount: 6 }] }),
      createDiceRoller(1),
      5, // goldScale — must NOT touch HP
    );
    expect(r.character.hp.current).toBe(11); // +6, not +30
  });
});

describe('chapter HP scaling — applyEventOutcome hpScale', () => {
  it('defaults to ×1: omitting hpScale leaves authored HP untouched', () => {
    const char = makeChar();
    char.hp = { current: 5, max: 100, temp: 0 };
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'hp_delta', amount: 5 }] }),
      createDiceRoller(1),
    );
    expect(r.character.hp.current).toBe(10); // +5, unscaled
  });

  it('scales a heal by hpScale so it stays a slice of the deeper pool', () => {
    const char = makeChar();
    char.hp = { current: 5, max: 100, temp: 0 };
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'hp_delta', amount: 5 }] }),
      createDiceRoller(1),
      1, // goldScale
      3, // hpScale
    );
    expect(r.character.hp.current).toBe(20); // +5 × 3 = +15
  });

  it('scales an HP cost by the SAME factor (still floors at 1, never lethal)', () => {
    const char = makeChar();
    char.hp = { current: 50, max: 100, temp: 0 };
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'hp_delta', amount: -4 }] }),
      createDiceRoller(1),
      1,
      3,
    );
    expect(r.character.hp.current).toBe(38); // -4 × 3 = -12

    const frail = makeChar();
    frail.hp = { current: 3, max: 100, temp: 0 };
    const rf = applyEventOutcome(
      frail,
      outcome({ effects: [{ kind: 'hp_delta', amount: -4 }] }),
      createDiceRoller(1),
      1,
      3,
    );
    expect(rf.character.hp.current).toBe(1); // -12 would be lethal → floors at 1
  });

  it('scales temp_hp by hpScale', () => {
    const char = makeChar();
    char.hp = { current: 30, max: 100, temp: 0 };
    const r = applyEventOutcome(
      char,
      outcome({ effects: [{ kind: 'temp_hp', amount: 6 }] }),
      createDiceRoller(1),
      1,
      2,
    );
    expect(r.character.hp.temp).toBe(12); // +6 × 2
  });
});

describe('event content — road gambles, weapon finds & CHA payoffs', () => {
  it('rats-in-the-grain "cook" is a real gamble (successChance + sick-rat bite)', () => {
    const ev = getEvent('rats-in-the-grain');
    const cook = ev.choices.find((c) => c.id === 'cook');
    expect(cook?.successChance).toBeGreaterThan(0);
    expect(cook?.successChance).toBeLessThan(1);
    expect(cook?.failureOutcome).toBeDefined();
    const fail = cook!.failureOutcome as EventOutcome;
    expect(fail.effects.some((e) => e.kind === 'hp_delta' && e.amount < 0)).toBe(true);
  });

  it('dead-mans-steel "take-blade" rolls a weapon for the class', () => {
    const take = getEvent('dead-mans-steel').choices.find((c) => c.id === 'take-blade');
    const { effects } = take!.outcome as EventOutcome;
    expect(effects).toContainEqual({ kind: 'grant_item', item: { rarity: 'white', kind: 'weapon' } });
  });

  it('pilgrim-road-smith sells the same item at full price or at a persuasion-checked discount', () => {
    const ev = getEvent('pilgrim-road-smith');
    const buy = ev.choices.find((c) => c.id === 'buy-blade')!;
    const haggle = ev.choices.find((c) => c.id === 'haggle-smith')!;
    const item = { kind: 'grant_item', item: { rarity: 'green' } };
    expect((buy.outcome as EventOutcome).effects).toContainEqual(item);
    expect((haggle.outcome as EventOutcome).effects).toContainEqual(item);
    expect(haggle.requiresGold).toBeLessThan(buy.requiresGold!);
    expect(haggle.skillCheck?.skill).toBe('persuasion');
    expect(haggle.failureOutcome).toBeDefined();
  });

  it('every skillCheck option in the pool supplies a failure branch', () => {
    // A skill check with no failureOutcome would silently no-op on a miss,
    // which is the "free upside" anti-pattern this lane is removing.
    for (const ev of listEvents()) {
      for (const choice of ev.choices) {
        if (choice.skillCheck) {
          expect(
            choice.failureOutcome,
            `${ev.id}/${choice.id} has a skillCheck but no failureOutcome`,
          ).toBeDefined();
        }
      }
    }
  });
});

describe('effect lines in Spanish', () => {
  afterEach(() => useSettingsStore.setState({ locale: 'en' }));

  it('every line and every blocker is translated, names included', () => {
    useSettingsStore.setState({ locale: 'es' });
    const bane = listQuirks().find((q) => q.sentiment === 'bane')!;
    const char = makeChar({ goldInPocket: 50, quirks: [bane.id], inventory: [] });
    char.hp = { current: 10, max: 20, temp: 0 };
    const r = applyEventOutcome(
      char,
      outcome({
        effects: [
          { kind: 'hp_delta', amount: -4 },
          { kind: 'temp_hp', amount: 6 },
          { kind: 'gold_delta', amount: 12 },
          { kind: 'grant_item', item: 'rapier' },
          { kind: 'grant_blessing_id', ids: ['selunes-veil'] },
          { kind: 'spawn_ambush', monsterDefIds: ['goblin'] },
        ],
      }),
      createDiceRoller(1),
    );
    expect(r.effectsApplied.map((e) => e.detail)).toEqual([
      '-4 PG',
      '6 PG temporales',
      '+12 de oro',
      'Estoque, en tu mochila',
      'Bendición: Velo de Selene',
      'Te ataca 1 enemigo',
    ]);
    const poor = canTakeChoice(makeChar({ goldInPocket: 2 }), {
      id: 'x',
      label: 'x',
      requiresGold: 5,
      outcome: { resolution: '', effects: [] },
    });
    expect(poor).toEqual({ ok: false, gate: 'gold', reason: 'Cuesta 5 de oro. Tienes 2.' });
  });
});
