import { describe, it, expect } from 'vitest';
import {
  createGodwakeDelve,
} from './createDelve';
import { applyEventOutcome } from './applyEventOutcome';
import { getEvent } from '../../content/events';
import {
  BOSS_INTEL_CARDS,
  getBossIntelCard,
  bossIntelBuffFor,
  intelEventIdFor,
} from '../../content/bossIntel';
import { createCombat } from '../combat/createCombat';
import { getMonster } from '../../content/monsters';
import esBossIntel from '../../i18n/locales/es/bossIntel.json';
import { useSettingsStore } from '../../stores/settingsStore';
import { createDiceRoller } from '../dice';
import type { Character } from '../../types/character';
import type { EventOutcome } from '../../schemas/event';

function dummyCharacter(): Character {
  return {
    id: 'dummy',
    name: 'Test',
    raceId: 'human',
    classId: 'fighter',
    subclassId: null,
    baseAbilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    level: 1,
    xp: 0,
    skillProficiencies: [],
    expertSkills: [],
    hp: { current: 20, max: 20, temp: 0 },
    hitDice: { current: 1, max: 1, die: 10 },
    conditions: [],
    inventory: [],
    equipped: { mainHand: null, offHand: null, armor: null },
    resources: {},
    actionEconomy: {
      actionUsed: false,
      bonusActionUsed: false,
      reactionUsed: false,
    },
    quirks: [],
    blessings: [],
    goldInPocket: 100,
    renown: 0,
  };
}

function roller() {
  return createDiceRoller(1);
}

describe('boss intel rooms — placement', () => {
  it('Godwake delve has an intel event 1 room before each chapter boss', () => {
    const d = createGodwakeDelve(1);
    const bosses = d.rooms
      .map((r, i) => ({ r, i }))
      .filter(({ r }) => r.kind === 'boss');
    expect(bosses.length).toBeGreaterThanOrEqual(6);
    // Each boss's own intel beat sits exactly one room before it — derived from
    // the boss def id, so appended chapters (Ch7-9) are covered automatically.
    for (const { r, i } of bosses) {
      const before = d.rooms[i - 1];
      const bossDefId = r.monsters?.[0]?.defId;
      expect(before.kind).toBe('event');
      expect(before.eventTemplateId).toBe(intelEventIdFor(bossDefId!));
    }
  });

  it('every boss intel card has a corresponding registered event template', () => {
    for (const card of BOSS_INTEL_CARDS) {
      expect(() => getEvent(intelEventIdFor(card.bossDefId))).not.toThrow();
    }
  });
});

describe('boss intel rooms — choices', () => {
  it('finding the weak spot readies the free edge for the right boss (no gold cost)', () => {
    const tpl = getEvent(intelEventIdFor('duergar-ilyich'));
    const free = tpl.choices.find((c) => c.id === 'find-weak-spot');
    expect(free).toBeTruthy();
    expect(free?.requiresGold).toBeUndefined();
    const character = dummyCharacter();
    const outcome = free!.outcome as EventOutcome;
    const result = applyEventOutcome(character, outcome, roller());
    expect(result.character.bossIntel?.['duergar-ilyich']).toBe('weak-spot');
    expect(result.character.goldInPocket).toBe(100);
  });

  it('studying the approach deducts the chapter-scaled coin cost and readies the battle plan', () => {
    const cases: Array<[string, number]> = [
      ['duergar-ilyich', 25],
      ['athkatla-magistrate', 60],
      ['asylum-director', 105],
      ['drow-matron-mother', 160],
    ];
    for (const [bossDefId, expectedPrice] of cases) {
      const tpl = getEvent(intelEventIdFor(bossDefId));
      const paid = tpl.choices.find((c) => c.id === 'study-the-approach');
      expect(paid?.requiresGold).toBe(expectedPrice);
      // Purse above the steepest Ch4 fee so every deduction lands exactly.
      const character = { ...dummyCharacter(), goldInPocket: 500 };
      const outcome = paid!.outcome as EventOutcome;
      const result = applyEventOutcome(character, outcome, roller());
      expect(result.character.goldInPocket).toBe(500 - expectedPrice);
      expect(result.character.bossIntel?.[bossDefId]).toBe('battle-plan');
    }
  });

  it('walking past sets the bold-approach flag and never readies a buff', () => {
    const tpl = getEvent(intelEventIdFor('drow-matron-mother'));
    const past = tpl.choices.find((c) => c.id === 'walk-past');
    expect(past).toBeTruthy();
    const character = dummyCharacter();
    const outcome = past!.outcome as EventOutcome;
    const result = applyEventOutcome(character, outcome, roller());
    expect(result.character.boldApproachBosses).toContain('drow-matron-mother');
    expect(result.character.bossIntel?.['drow-matron-mother']).toBeUndefined();
    expect(result.character.goldInPocket).toBe(100);
  });

  it('battle-plan supersedes weak-spot when both fire on the same boss', () => {
    const character = dummyCharacter();
    const after1 = applyEventOutcome(
      character,
      {
        resolution: '',
        effects: [
          { kind: 'grant_boss_buff', bossDefId: 'asylum-director', tier: 'weak-spot' },
        ],
      },
      roller(),
    );
    const after2 = applyEventOutcome(
      after1.character,
      {
        resolution: '',
        effects: [
          { kind: 'grant_boss_buff', bossDefId: 'asylum-director', tier: 'battle-plan' },
        ],
      },
      roller(),
    );
    expect(after2.character.bossIntel?.['asylum-director']).toBe('battle-plan');
  });

  it('weak-spot does not downgrade an existing battle-plan', () => {
    const character: Character = {
      ...dummyCharacter(),
      bossIntel: { 'asylum-director': 'battle-plan' },
    };
    const after = applyEventOutcome(
      character,
      {
        resolution: '',
        effects: [
          { kind: 'grant_boss_buff', bossDefId: 'asylum-director', tier: 'weak-spot' },
        ],
      },
      roller(),
    );
    expect(after.character.bossIntel?.['asylum-director']).toBe('battle-plan');
  });

  it('walk-past flag is idempotent (re-applying does not double-list)', () => {
    const character: Character = {
      ...dummyCharacter(),
      boldApproachBosses: ['duergar-ilyich'],
    };
    const after = applyEventOutcome(
      character,
      {
        resolution: '',
        effects: [{ kind: 'mark_bold_approach', bossDefId: 'duergar-ilyich' }],
      },
      roller(),
    );
    expect(after.character.boldApproachBosses).toEqual(['duergar-ilyich']);
  });

  it('reports the walk-past reward as +10% gold (matches the applied 1.10x multiplier)', () => {
    const after = applyEventOutcome(
      dummyCharacter(),
      {
        resolution: '',
        effects: [{ kind: 'mark_bold_approach', bossDefId: 'duergar-ilyich' }],
      },
      roller(),
    );
    const detail = after.effectsApplied.find((e) => e.kind === 'mark_bold_approach')?.detail;
    expect(detail).toBe('+10% gold from the boss');
  });
});

describe('boss intel — buff definitions', () => {
  it('weak-spot is the minor opener edge for every boss (advantage, no gird, no brace)', () => {
    for (const card of BOSS_INTEL_CARDS) {
      const buff = bossIntelBuffFor(card.bossDefId, 'weak-spot');
      expect(buff).toBeTruthy();
      expect(buff!.firstStrikeAdvantage).toBe(true);
      expect(buff!.bracedSave).toBe(false);
      expect(buff!.tempHp).toBe(0);
    }
  });

  it('battle-plan adds the braced save and a chapter-scaled temp-HP gird', () => {
    for (const card of BOSS_INTEL_CARDS) {
      const buff = bossIntelBuffFor(card.bossDefId, 'battle-plan');
      expect(buff).toBeTruthy();
      expect(buff!.firstStrikeAdvantage).toBe(true);
      expect(buff!.bracedSave).toBe(true);
      // Gird = 3·(chapter+1): Ch1 → 6, Ch6 → 21, Ch8 → 27.
      expect(buff!.tempHp).toBe(3 * (card.chapter + 1));
    }
  });

  it('returns null for an unknown boss', () => {
    expect(bossIntelBuffFor('not-a-boss', 'weak-spot')).toBeNull();
  });

  it('weak-spot swaps to the braced save for lean-casters, stays the strike for lean-martials', () => {
    // Lean-casters (combatLean — class + subclass): incl. the Radiant paladin.
    for (const c of [
      { classId: 'wizard', subclassId: null },
      { classId: 'druid', subclassId: null },
      { classId: 'bard', subclassId: null },
      { classId: 'bard', subclassId: 'lore' },
      { classId: 'paladin', subclassId: 'radiant' },
    ] as const) {
      const buff = bossIntelBuffFor('asylum-director', 'weak-spot', c);
      expect(buff!.bracedSave).toBe(true);
      expect(buff!.firstStrikeAdvantage).toBe(false);
      expect(buff!.description).toContain('save');
    }
    // Lean-martials: incl. Bulwark / the un-sworn paladin, Valor bard, Moon druid.
    for (const c of [
      { classId: 'fighter', subclassId: null },
      { classId: 'monk', subclassId: null },
      { classId: 'paladin', subclassId: null },
      { classId: 'paladin', subclassId: 'bulwark' },
      { classId: 'bard', subclassId: 'valor' },
      { classId: 'druid', subclassId: 'circle-of-the-moon' },
    ] as const) {
      const buff = bossIntelBuffFor('asylum-director', 'weak-spot', c);
      expect(buff!.firstStrikeAdvantage).toBe(true);
      expect(buff!.bracedSave).toBe(false);
    }
  });

  it('gives casters the attack against the two bosses that never ask for a save', () => {
    const attack = BOSS_INTEL_CARDS.filter(
      (card) => bossIntelBuffFor(card.bossDefId, 'weak-spot', { classId: 'wizard', subclassId: null })!.firstStrikeAdvantage,
    );
    expect(attack.map((card) => card.bossDefId)).toEqual(['duergar-ilyich', 'yaga-shura']);
  });

  it('names the edge in the language of the game', () => {
    useSettingsStore.setState({ locale: 'es' });
    const buff = bossIntelBuffFor('duergar-ilyich', 'battle-plan')!;
    expect(buff.label).toBe('Plan de pelea');
    expect(buff.description).toBe('Ventaja en tu primer ataque y en tu primera salvación, y 6 PG temporales.');
    useSettingsStore.setState({ locale: 'en' });
  });
});

describe('boss intel — applied at the boss fight (createCombat)', () => {
  it('weak-spot arms advantage on the opening strike, no gird, no braced save', () => {
    const def = getMonster('duergar-ilyich');
    const character: Character = {
      ...dummyCharacter(),
      bossIntel: { 'duergar-ilyich': 'weak-spot' },
    };
    const { character: after } = createCombat({
      character,
      monsters: [{ def }],
      isBoss: true,
    });
    expect(after.nextAttackAdvantage).toBe(true);
    expect(after.nextSaveAdvantage).toBeFalsy();
    expect(after.hp.temp).toBe(0);
  });

  it('battle-plan arms opening strike + braced save + the chapter gird', () => {
    const def = getMonster('duergar-ilyich');
    const character: Character = {
      ...dummyCharacter(),
      bossIntel: { 'duergar-ilyich': 'battle-plan' },
    };
    const { character: after } = createCombat({
      character,
      monsters: [{ def }],
      isBoss: true,
    });
    expect(after.nextAttackAdvantage).toBe(true);
    expect(after.nextSaveAdvantage).toBe(true);
    expect(after.hp.temp).toBe(6); // Karzok is chapter 1 → 6 temp HP
  });

  it('does not apply the buff to a non-boss encounter', () => {
    const def = getMonster('duergar-ilyich');
    const character: Character = {
      ...dummyCharacter(),
      bossIntel: { 'duergar-ilyich': 'battle-plan' },
    };
    const { character: after } = createCombat({
      character,
      monsters: [{ def }],
      isBoss: false,
    });
    expect(after.nextAttackAdvantage).toBeFalsy();
    expect(after.nextSaveAdvantage).toBeFalsy();
    expect(after.hp.temp).toBe(0);
  });

  it('does not apply when the readied intel is for a different boss', () => {
    const def = getMonster('duergar-ilyich');
    const character: Character = {
      ...dummyCharacter(),
      bossIntel: { 'asylum-director': 'battle-plan' },
    };
    const { character: after } = createCombat({
      character,
      monsters: [{ def }],
      isBoss: true,
    });
    expect(after.nextAttackAdvantage).toBeFalsy();
    expect(after.hp.temp).toBe(0);
  });
});

describe('boss intel cards — content', () => {
  it('exposes one card per chapter boss', () => {
    const ids = BOSS_INTEL_CARDS.map((c) => c.bossDefId);
    // No boss carries two cards.
    expect(new Set(ids).size).toBe(ids.length);
    // The Ch1-6 spine plus the L20-expansion bosses (Ch7 Drowned Custodian
    // through the BG2 endgame Ch14 Maevra) are all present.
    expect(ids).toEqual(
      expect.arrayContaining([
        'duergar-ilyich',
        'athkatla-magistrate',
        'asylum-director',
        'drow-matron-mother',
        'hollow-dawn',
        'the-unmade',
        'drowned-custodian', // Ch7 — The Drowned Archive
        'ashen-marshal', // Ch8 — The Ashfall March
        'the-hollow-pretender', // Ch9 — The Court of Masks
        'nizidramaniiyt', // Ch10 — Tor Maladin
        'irenicus', // Ch11 — The Trials of the Pit
        'yaga-shura', // Ch12 — The Siege of Karthen
        'abazigal', // Ch13 — The Last of the Five
        'melissan', // Ch14 — The Throne of the Slain God
      ]),
    );
    // Every card foreshadows a registered monster.
    for (const id of ids) expect(() => getMonster(id)).not.toThrow();
  });

  it('every card has a unique coin cost scaling super-linearly with chapter', () => {
    const prices = BOSS_INTEL_CARDS.map((c) => c.coinCost);
    expect(new Set(prices).size).toBe(prices.length);
    expect(getBossIntelCard('duergar-ilyich')?.coinCost).toBe(25);
    expect(getBossIntelCard('athkatla-magistrate')?.coinCost).toBe(60);
    expect(getBossIntelCard('asylum-director')?.coinCost).toBe(105);
    expect(getBossIntelCard('drow-matron-mother')?.coinCost).toBe(160);
    expect(getBossIntelCard('hollow-dawn')?.coinCost).toBe(225);
    // Each step grows faster than the last — tracks the rising purse by chapter.
    const steps = prices.slice(1).map((p, i) => p - prices[i]);
    expect(steps.every((s, i) => i === 0 || s > steps[i - 1])).toBe(true);
  });

  describe.each(BOSS_INTEL_CARDS.map((card) => [card.bossDefId, card] as const))('%s: the texts tell the truth', (id, card) => {
    const def = getMonster(id);
    const phases = def.phases ?? [];
    const rage = def.bossMechanic === 'battle-rage' ? 2 : 0;
    const saves = [...def.actions, ...phases.flatMap((p) => p.addActions ?? [])]
      .filter((a) => a.kind === 'paralyze' || a.kind === 'debuff')
      .map((a) => `${a.saveAbility} ${a.saveDC}`);
    const en = card.battlePlanResolution;
    const es = (esBossIntel as Record<string, Record<string, string>>)[id].battlePlanResolution;
    const ABILITY: Record<string, string> = {
      Wisdom: 'wis', Constitution: 'con', Strength: 'str',
      Sabiduría: 'wis', Constitución: 'con', Fuerza: 'str',
    };
    const saidEn = [...en.matchAll(/DC (\d+) (\w+) save/g)].map((m) => `${ABILITY[m[2]]} ${m[1]}`);
    const saidEs = [...es.matchAll(/salvación de (\S+) CD (\d+)/g)].map((m) => `${ABILITY[m[1]]} ${m[2]}`);

    it('quotes real saves, the same ones in both languages', () => {
      expect(saidEs).toEqual(saidEn);
      // The cards from Chapter 10 on name the ability and leave the DC out.
      if (card.chapter < 10) expect(new Set(saidEn)).toEqual(new Set(saves));
      else expect(saves).toEqual(expect.arrayContaining(saidEn));
    });

    it('quotes the real damage and AC swing below half health', () => {
      const harder = phases.reduce((n, p) => n + (p.bonusDamage ?? 0), 0) + rage;
      const lessAc = -phases.reduce((n, p) => n + (p.acDelta ?? 0), 0);
      for (const m of [...en.matchAll(/for (\d+) more/g), ...es.matchAll(/(\d+) más fuerte/g)]) expect(Number(m[1])).toBe(harder);
      for (const m of [...en.matchAll(/(\d+) (?:less )?AC/g), ...es.matchAll(/(\d+) (?:menos )?de CA/g)]) expect(Number(m[1])).toBe(lessAc);
    });

    it('says what walking past pays', () => {
      expect(card.walkPastResolution).toContain('10% more gold');
      expect((esBossIntel as Record<string, Record<string, string>>)[id].walkPastResolution).toContain('10% más de oro');
    });
  });

  it('every card carries the resolution prose for all three choices', () => {
    for (const card of BOSS_INTEL_CARDS) {
      expect(card.weakSpotResolution.length).toBeGreaterThan(0);
      expect(card.battlePlanResolution.length).toBeGreaterThan(0);
      expect(card.walkPastResolution.length).toBeGreaterThan(0);
    }
  });
});
