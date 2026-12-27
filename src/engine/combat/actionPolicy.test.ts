import { describe, it, expect } from 'vitest';
import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import type { RaceId } from '../../schemas/ids';
import { createCharacter, STANDARD_ARRAY } from '../character/initialize';
import { simulateLevelUp } from '../character/leveling';
import { createDiceRoller } from '../dice';
import { getMonster, _setTestMonster } from '../../content/monsters';
import { getSpell } from '../../content/spells';
import { isWildShaped } from '../character/derived';
import { createCombat } from './createCombat';
import { chooseCombatAction, applyPlannedAction } from './actionPolicy';
import { applyParalyze, lockOutActionEconomy } from './holdPerson';
import { makeHero, openFight, patchFoe } from '../../test/fight';

function rogue(): Character {
  const c = createCharacter({
    id: 'p-rogue',
    name: 'Shiv',
    raceId: 'wood-elf' as RaceId,
    classId: 'rogue',
    baseAbilityScores: {
      str: STANDARD_ARRAY[5],
      dex: STANDARD_ARRAY[0],
      con: STANDARD_ARRAY[1],
      int: STANDARD_ARRAY[2],
      wis: STANDARD_ARRAY[3],
      cha: STANDARD_ARRAY[4],
    },
    skillProficiencies: ['stealth', 'sleight-of-hand'],
  });
  return {
    ...c,
    inventory: [{ itemId: 'rapier' }, { itemId: 'potion-of-healing' }],
    equipped: { mainHand: { itemId: 'rapier' }, offHand: null, armor: { itemId: 'leather-armor' } },
  };
}

function fighter(): Character {
  const c = createCharacter({
    id: 'p-fighter',
    name: 'Brick',
    raceId: 'human' as RaceId,
    classId: 'fighter',
    baseAbilityScores: {
      str: STANDARD_ARRAY[0],
      con: STANDARD_ARRAY[1],
      dex: STANDARD_ARRAY[2],
      wis: STANDARD_ARRAY[3],
      cha: STANDARD_ARRAY[4],
      int: STANDARD_ARRAY[5],
    },
    skillProficiencies: ['athletics', 'perception'],
  });
  return {
    ...c,
    inventory: [{ itemId: 'longsword' }, { itemId: 'potion-of-healing' }],
    equipped: { mainHand: { itemId: 'longsword' }, offHand: { itemId: 'shield' }, armor: { itemId: 'leather-armor' } },
  };
}

function wizard(): Character {
  const c = createCharacter({
    id: 'p-wizard',
    name: 'Quill',
    raceId: 'human' as RaceId,
    classId: 'wizard',
    baseAbilityScores: {
      int: STANDARD_ARRAY[0],
      con: STANDARD_ARRAY[1],
      dex: STANDARD_ARRAY[2],
      wis: STANDARD_ARRAY[3],
      cha: STANDARD_ARRAY[4],
      str: STANDARD_ARRAY[5],
    },
    skillProficiencies: ['arcana', 'investigation'],
  });
  return {
    ...c,
    inventory: [{ itemId: 'dagger' }, { itemId: 'potion-of-healing' }],
    equipped: { mainHand: { itemId: 'dagger' }, offHand: null, armor: null },
  };
}

function druid(): Character {
  const c = createCharacter({
    id: 'p-druid',
    name: 'Bramble',
    raceId: 'wood-elf' as RaceId,
    classId: 'druid',
    baseAbilityScores: {
      wis: STANDARD_ARRAY[0],
      con: STANDARD_ARRAY[1],
      dex: STANDARD_ARRAY[2],
      int: STANDARD_ARRAY[3],
      cha: STANDARD_ARRAY[4],
      str: STANDARD_ARRAY[5],
    },
    skillProficiencies: ['nature', 'survival'],
  });
  return {
    ...c,
    inventory: [{ itemId: 'dagger' }, { itemId: 'potion-of-healing' }],
    equipped: { mainHand: { itemId: 'dagger' }, offHand: null, armor: null },
  };
}

function atLevel(builder: () => Character, level: number): Character {
  let c = builder();
  while (c.level < level) c = simulateLevelUp({ ...c, xp: 9_999_999 });
  return c;
}

/** Raise every living monster's current HP so a control threshold (e.g. the
 *  Entangle `> HOLD_PERSON_MIN_HP` gate) is met regardless of the trash statblock. */
function setLiveHp(state: CombatState, hp: number): CombatState {
  return {
    ...state,
    combatants: state.combatants.map((c) =>
      c.kind === 'monster'
        ? { ...c, instance: { ...c.instance, hp: { current: hp, max: hp, temp: 0 } } }
        : c,
    ),
  };
}

/** Spawn a realistic combat-start state (class buffs applied) for `classId`. */
function startCombat(c: Character, monsters: { defId: string; count: number }[]) {
  const roller = createDiceRoller(1);
  const defs = monsters.flatMap((m) =>
    Array.from({ length: m.count }, () => ({ def: getMonster(m.defId) })),
  );
  return createCombat({ roller, character: c, monsters: defs });
}

describe('chooseCombatAction', () => {
  it('picks AoE (Fireball) against a crowd when a 3rd-level slot is up', () => {
    const { state, character } = startCombat(atLevel(wizard, 5), [{ defId: 'goblin', count: 3 }]);
    expect((character.resources.knownSpells ?? [])).toContain('fireball');
    const action = chooseCombatAction(state, character);
    expect(action).toEqual(expect.objectContaining({ kind: 'cast', spellId: 'fireball' }));
  });

  it('does NOT burn the 3rd-level slot on one weak enemy — at-will or a cheap finish instead', () => {
    const { state, character } = startCombat(atLevel(wizard, 5), [{ defId: 'goblin', count: 1 }]);
    const action = chooseCombatAction(state, character);
    // The big slot is reserved for crowds/bosses. A single weak foe gets the
    // free cantrip or, when the gently-scaled cantrip can't one-shot it, a
    // single cheap Magic Missile to remove it a turn sooner — never Fireball.
    const spellId = (action as { kind: string; spellId?: string }).spellId;
    expect(['fire-bolt', 'magic-missile']).toContain(spellId);
  });

  it('finishes a low-HP target with Magic Missile (guaranteed, no roll)', () => {
    const { state, character } = startCombat(wizard(), [{ defId: 'goblin', count: 1 }]);
    const goblin = state.combatants.find((c) => c.kind === 'monster');
    if (goblin?.kind === 'monster') goblin.instance.hp.current = 4; // ≤ MM guaranteed min
    const action = chooseCombatAction(state, character);
    expect(action).toEqual(expect.objectContaining({ kind: 'cast', spellId: 'magic-missile' }));
  });

  it('falls back to a cantrip when all spell slots are spent', () => {
    const { state, character } = startCombat(atLevel(wizard, 5), [{ defId: 'goblin', count: 3 }]);
    const dry: Character = {
      ...character,
      resources: { ...character.resources, spellSlots: { 1: 0, 2: 0, 3: 0, 4: 0 } },
    };
    const action = chooseCombatAction(state, dry);
    expect(action).toEqual(expect.objectContaining({ kind: 'cast', spellId: 'fire-bolt' }));
  });

  it('drinks a potion when critically wounded (rogue, bonus action)', () => {
    const { state, character } = startCombat(rogue(), [{ defId: 'goblin', count: 1 }]);
    const hurt: Character = {
      ...character,
      hp: { ...character.hp, current: Math.floor(character.hp.max * 0.2) },
    };
    const action = chooseCombatAction(state, hurt);
    expect(action.kind).toBe('item');
  });

  it('opens with Cunning Action: Quick Strike — the opener already lands Sneak (rogue)', () => {
    const { state, character } = startCombat(rogue(), [{ defId: 'goblin', count: 1 }]);
    expect((character.resources.cunningActionUsesRemaining ?? 0)).toBeGreaterThan(0);
    const action = chooseCombatAction(state, character);
    expect(action).toEqual({ kind: 'cunning-action', choice: 'quick-strike' });
  });

  it('sets up with Cunning Action: Hide on a later turn when Sneak needs the angle (rogue)', () => {
    const { state, character } = startCombat(rogue(), [{ defId: 'goblin', count: 1 }]);
    // Past the opener, a full-HP (un-bloodied) mark, a rapier (no dagger
    // synergy): the only way to land Sneak this turn is to Hide for advantage.
    const later = { ...state, playerHasAttacked: true };
    const action = chooseCombatAction(later, character);
    expect(action).toEqual({ kind: 'cunning-action', choice: 'hide' });
  });

  it('attacks the focus target when healthy (fighter)', () => {
    const { state, character } = startCombat(fighter(), [{ defId: 'goblin', count: 1 }]);
    const action = chooseCombatAction(state, character);
    expect(action.kind).toBe('attack');
  });

  it('spends Second Wind when a Fighter drops below half', () => {
    const { state, character } = startCombat(fighter(), [{ defId: 'goblin', count: 1 }]);
    const hurt: Character = {
      ...character,
      hp: { ...character.hp, current: Math.floor(character.hp.max * 0.4) },
    };
    const action = chooseCombatAction(state, hurt);
    expect(action.kind).toBe('second-wind');
  });

  it('Action Surges after the action is spent while outnumbered', () => {
    const { state, character } = startCombat(atLevel(fighter, 3), [{ defId: 'goblin', count: 2 }]);
    const surged: Character = {
      ...character,
      actionEconomy: { ...character.actionEconomy, actionUsed: true, bonusActionUsed: true },
      resources: { ...character.resources, actionSurgeRemaining: 1 },
    };
    const action = chooseCombatAction(state, surged);
    expect(action.kind).toBe('action-surge');
  });

  it('drains (Vampiric Touch) when hurt — damage that also heals beats plinking', () => {
    const { state, character } = startCombat(atLevel(wizard, 5), [{ defId: 'goblin', count: 1 }]);
    const hurt: Character = {
      ...character,
      hp: { ...character.hp, current: Math.floor(character.hp.max * 0.5) },
      resources: {
        ...character.resources,
        knownSpells: ['fire-bolt', 'vampiric-touch'],
        spellSlots: { 1: 2, 2: 0, 3: 2, 4: 0 },
      },
    };
    const action = chooseCombatAction(state, hurt);
    expect(action).toEqual(expect.objectContaining({ kind: 'cast', spellId: 'vampiric-touch' }));
  });

  it('uses a FOCUSED nuke (Lightning Bolt) on a lone beefy boss — never AoE on one target', () => {
    const { state, character } = startCombat(atLevel(wizard, 5), [{ defId: 'goblin', count: 1 }]);
    const ctrl: Character = {
      ...character,
      resources: {
        ...character.resources,
        knownSpells: ['fire-bolt', 'fireball', 'lightning-bolt'],
        spellSlots: { 1: 0, 2: 0, 3: 2, 4: 0 },
      },
    };
    const boss = state.combatants.find((c) => c.kind === 'monster');
    if (boss?.kind === 'monster') boss.instance = { ...boss.instance, rank: 'boss', hp: { ...boss.instance.hp, current: 60 } }; // beefy, below capstone bar
    const action = chooseCombatAction(state, ctrl);
    expect(action).toEqual(expect.objectContaining({ kind: 'cast', spellId: 'lightning-bolt' }));
    if (action.kind === 'cast') expect(action.targetId).toBe(boss?.id);
  });

  it('saves the 9th-level capstone for a TRUE boss; a mid elite gets a mid-tier nuke', () => {
    const { state, character } = startCombat(atLevel(wizard, 5), [{ defId: 'goblin', count: 1 }]);
    const ctrl: Character = {
      ...character,
      resources: {
        ...character.resources,
        knownSpells: ['fire-bolt', 'lightning-bolt', 'unmake'],
        spellSlots: { 1: 0, 2: 0, 3: 2, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 1 },
      },
    };
    const m = state.combatants.find((c) => c.kind === 'monster');
    if (m?.kind === 'monster') m.instance = { ...m.instance, rank: 'elite', hp: { ...m.instance.hp, current: 60 } }; // below capstone bar
    expect(chooseCombatAction(state, ctrl)).toEqual(
      expect.objectContaining({ spellId: 'lightning-bolt' }),
    );
    if (m?.kind === 'monster') m.instance.hp.current = 120; // true boss
    expect(chooseCombatAction(state, ctrl)).toEqual(expect.objectContaining({ spellId: 'unmake' }));
  });

  it('hard-locks a true boss with Soul Snare when it cannot be burst', () => {
    const { state, character } = startCombat(atLevel(wizard, 5), [{ defId: 'the-unmade', count: 1 }]);
    const ctrl: Character = {
      ...character,
      resources: {
        ...character.resources,
        knownSpells: ['fire-bolt', 'soul-snare'],
        spellSlots: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 1 },
      },
    };
    const action = chooseCombatAction(state, ctrl);
    expect(action).toEqual(expect.objectContaining({ kind: 'cast', spellId: 'soul-snare' }));
  });

  it('opens a boss fight with Mage Armor when unarmored and no nuke is ready', () => {
    const { state, character } = startCombat(atLevel(wizard, 5), [{ defId: 'the-unmade', count: 1 }]);
    const ctrl: Character = {
      ...character,
      equipped: { ...character.equipped, armor: null },
      resources: {
        ...character.resources,
        knownSpells: ['fire-bolt', 'mage-armor'],
        mageArmorActive: false,
        spellSlots: { 1: 1, 2: 0, 3: 0, 4: 0 },
      },
    };
    expect(state.round).toBe(1);
    const action = chooseCombatAction(state, ctrl);
    expect(action).toEqual(expect.objectContaining({ kind: 'cast', spellId: 'mage-armor' }));
  });

  it('ends the turn when nothing productive remains', () => {
    const { state, character } = startCombat(fighter(), [{ defId: 'goblin', count: 1 }]);
    const spent: Character = {
      ...character,
      actionEconomy: { ...character.actionEconomy, actionUsed: true, bonusActionUsed: true },
      resources: { ...character.resources, secondWindAvailable: false, actionSurgeRemaining: 0 },
    };
    const action = chooseCombatAction(state, spent);
    expect(action.kind).toBe('end-turn');
  });
});

describe('chooseCombatAction — Druid Entangling Roots (bonus action)', () => {
  it('casts Entangle as the BONUS action against a meaty crowd, before the main action', () => {
    const { state, character } = startCombat(atLevel(druid, 5), [{ defId: 'goblin', count: 2 }]);
    expect(character.actionEconomy.bonusActionUsed).toBe(false);
    expect((character.resources.spellSlots?.[2] ?? 0)).toBeGreaterThan(0);
    // Goblins are too small to clear HOLD_PERSON_MIN_HP — beef them up so the
    // control gate is met (Entangle isn't wasted on near-dead trash).
    const beefy = setLiveHp(state, 30);
    const action = chooseCombatAction(beefy, character);
    expect(action).toEqual(
      expect.objectContaining({ kind: 'cast', spellId: 'entangling-roots' }),
    );
  });

  it('still spends the MAIN action the same turn after rooting (a cast, not end-turn)', () => {
    const { state, character } = startCombat(atLevel(druid, 5), [{ defId: 'goblin', count: 2 }]);
    const beefy = setLiveHp(state, 30);

    // Apply the bonus-action Entangle the policy picks…
    const first = chooseCombatAction(beefy, character);
    expect(first).toEqual(expect.objectContaining({ spellId: 'entangling-roots' }));
    const applied = applyPlannedAction(
      { roller: createDiceRoller(3), state: beefy, character },
      first,
    );
    expect(applied.character.actionEconomy.bonusActionUsed).toBe(true);
    expect(applied.character.actionEconomy.actionUsed).toBe(false);

    // …then the next pick is a real main-action play, NOT end-turn and NOT a
    // second (impossible) Entangle.
    const second = chooseCombatAction(applied.state, applied.character);
    expect(second.kind).not.toBe('end-turn');
    expect((second as { spellId?: string }).spellId).not.toBe('entangling-roots');
  });

  it('does NOT cast Entangle without a 2nd-level slot', () => {
    const { state, character } = startCombat(atLevel(druid, 5), [{ defId: 'goblin', count: 2 }]);
    const beefy = setLiveHp(state, 30);
    const noSlot: Character = {
      ...character,
      resources: {
        ...character.resources,
        spellSlots: { ...(character.resources.spellSlots ?? {}), 2: 0 },
      },
    };
    const action = chooseCombatAction(beefy, noSlot);
    expect((action as { spellId?: string }).spellId).not.toBe('entangling-roots');
  });

  it('does NOT cast Entangle on a lone foe (no crowd to root)', () => {
    const { state, character } = startCombat(atLevel(druid, 5), [{ defId: 'goblin', count: 1 }]);
    const beefy = setLiveHp(state, 30);
    const action = chooseCombatAction(beefy, character);
    expect((action as { spellId?: string }).spellId).not.toBe('entangling-roots');
  });
});

describe('bot targeting — kill the summoner, not its spawn (owner report 2026-06-12)', () => {
  it('focuses the Mask-Chamberlain over fresher low-HP Mirror-Doubles', async () => {
    const { chooseCombatAction } = await import('./actionPolicy');
    const { createCombat } = await import('./createCombat');
    const { getMonster } = await import('../../content/monsters');
    const { createDiceRoller } = await import('../dice');
    const { buildPlayerCharacter, presetCreationInput } = await import(
      '../character/defaultCharacter'
    );

    const roller = createDiceRoller('kill-the-source');
    let fighter = buildPlayerCharacter(presetCreationInput('fighter'));
    fighter = { ...fighter, level: 12 };
    const made = createCombat({
      roller,
      character: fighter,
      monsters: [
        { def: getMonster('mask-chamberlain') },
        { def: getMonster('mirror-double') },
        { def: getMonster('mirror-double') },
      ],
    });
    // Wound the doubles so naive lowest-HP focus would eat them first.
    const state = {
      ...made.state,
      combatants: made.state.combatants.map((c) =>
        c.kind === 'monster' && c.instance.defId === 'mirror-double'
          ? { ...c, instance: { ...c.instance, hp: { ...c.instance.hp, current: 5 } } }
          : c,
      ),
    };
    // A martial class opens with target-less stance spends — walk the policy
    // through them; the first TARGETED action is the focus-fire read under test.
    const { applyPlannedAction } = await import('./actionPolicy');
    let st = state;
    let ch = made.character;
    let targeted: string | undefined;
    for (let i = 0; i < 5; i++) {
      const action = chooseCombatAction(st, ch, 'balanced');
      if ('targetId' in action && typeof action.targetId === 'string') {
        targeted = action.targetId;
        break;
      }
      if (action.kind === 'end-turn') break;
      const r = applyPlannedAction({ roller, state: st, character: ch }, action);
      if (r.state === st && r.character === ch) break;
      st = r.state;
      ch = r.character;
    }
    const target = st.combatants.find((c) => c.id === targeted);
    expect(target?.kind === 'monster' && target.instance.defId).toBe('mask-chamberlain');
  });
});

// ---------------------------------------------------------------------------
// Consumable tiers (#consumable-tiers): the emergency drink understands the
// ladder, and the one-fight encounter buffs are spent on ranked fights only.
// ---------------------------------------------------------------------------

describe('chooseCombatAction — tier-aware potion drinking', () => {
  function hurtTo(c: Character, current: number, max: number): Character {
    return { ...c, hp: { current, max, temp: 0 } };
  }

  function itemIdAt(c: Character, action: { kind: string; inventoryIndex?: number }): string {
    expect(action.kind).toBe('item');
    return c.inventory[action.inventoryIndex!].itemId;
  }

  it('drinks the SMALLEST draught that fully covers the deficit — the deep rungs stay banked', () => {
    const { state, character } = startCombat(rogue(), [{ defId: 'goblin', count: 1 }]);
    const hurt: Character = {
      ...hurtTo(character, 6, 20), // deficit 14
      inventory: [
        { itemId: 'potion-of-superior-healing' }, // 50% of 20 = 10 — does not cover
        { itemId: 'potion-of-greater-healing' }, // 4d4+4 avg 14 — covers exactly
        { itemId: 'potion-of-vigor' }, // 10 heal — does not cover
      ],
    };
    const action = chooseCombatAction(state, hurt);
    expect(itemIdAt(hurt, action)).toBe('potion-of-greater-healing');
  });

  it('when nothing covers, drinks the biggest panic value — Vigor and its over-shield', () => {
    const { state, character } = startCombat(rogue(), [{ defId: 'goblin', count: 1 }]);
    const hurt: Character = {
      ...hurtTo(character, 60, 200), // deficit 140 — nothing covers
      inventory: [
        { itemId: 'potion-of-healing' },
        { itemId: 'potion-of-vigor' }, // 100 heal + 50 temp = the biggest button
        { itemId: 'potion-of-superior-healing' }, // 100 heal
      ],
    };
    const action = chooseCombatAction(state, hurt);
    expect(itemIdAt(hurt, action)).toBe('potion-of-vigor');
  });

  it('on a covering tie, prefers the plain heal over burning Vigor (cautious profile)', () => {
    const { state, character } = startCombat(rogue(), [{ defId: 'goblin', count: 1 }]);
    const hurt: Character = {
      ...hurtTo(character, 10, 20), // deficit 10 — both 50% rungs cover exactly
      inventory: [{ itemId: 'potion-of-vigor' }, { itemId: 'potion-of-superior-healing' }],
    };
    const action = chooseCombatAction(state, hurt, 'cautious');
    expect(itemIdAt(hurt, action)).toBe('potion-of-superior-healing');
  });
});

describe('chooseCombatAction — encounter buffs vs ranked foes', () => {
  function rankFirstMonster(state: CombatState, rank: 'elite' | 'boss'): void {
    const m = state.combatants.find((c) => c.kind === 'monster');
    if (m?.kind === 'monster') m.instance.rank = rank;
  }

  it('drinks Oil of Sharpness against an elite while healthy', () => {
    const { state, character } = startCombat(rogue(), [{ defId: 'goblin', count: 1 }]);
    rankFirstMonster(state, 'elite');
    const armed: Character = {
      ...character,
      inventory: [{ itemId: 'elixir-of-iron' }, { itemId: 'oil-of-sharpness' }],
    };
    const action = chooseCombatAction(state, armed);
    expect(action.kind).toBe('item');
    expect(armed.inventory[(action as { inventoryIndex: number }).inventoryIndex].itemId).toBe(
      'oil-of-sharpness',
    );
  });

  it('drinks Elixir of Iron against a boss when hurt — the hide buys turns', () => {
    const { state, character } = startCombat(rogue(), [{ defId: 'goblin', count: 1 }]);
    rankFirstMonster(state, 'boss');
    const bloodied: Character = {
      ...character,
      hp: { ...character.hp, current: Math.floor(character.hp.max * 0.45) },
      inventory: [{ itemId: 'oil-of-sharpness' }, { itemId: 'elixir-of-iron' }],
    };
    const action = chooseCombatAction(state, bloodied);
    expect(action.kind).toBe('item');
    expect(
      bloodied.inventory[(action as { inventoryIndex: number }).inventoryIndex].itemId,
    ).toBe('elixir-of-iron');
  });

  it('never trickles a buff away on unranked trash', () => {
    const { state, character } = startCombat(rogue(), [{ defId: 'goblin', count: 1 }]);
    const armed: Character = {
      ...character,
      inventory: [{ itemId: 'oil-of-sharpness' }, { itemId: 'elixir-of-iron' }],
    };
    const action = chooseCombatAction(state, armed);
    expect(action.kind).not.toBe('item');
  });

  it('never re-drinks a buff already running this fight', () => {
    const { state, character } = startCombat(rogue(), [{ defId: 'goblin', count: 1 }]);
    rankFirstMonster(state, 'elite');
    const oiled: Character = {
      ...character,
      attackBonusEncounter: 2,
      damageBonusEncounter: 2,
      damageReductionEncounter: 3,
      inventory: [{ itemId: 'oil-of-sharpness' }, { itemId: 'elixir-of-iron' }],
    };
    const action = chooseCombatAction(state, oiled);
    expect(action.kind).not.toBe('item');
  });
});

describe('paladin bot — Compel obeys the single-foe gate (the Hold-Person directive)', () => {
  it('never compels into a crowd; the lone scary survivor may be bound', async () => {
    const { chooseCombatAction, applyPlannedAction } = await import('./actionPolicy');
    const { createCombat } = await import('./createCombat');
    const { getMonster } = await import('../../content/monsters');
    const { createDiceRoller } = await import('../dice');
    const { buildPlayerCharacter, presetCreationInput } = await import(
      '../character/defaultCharacter'
    );

    const roller = createDiceRoller('compel-gate');
    const mkPaladin = () => {
      let p = buildPlayerCharacter(presetCreationInput('paladin'));
      p = {
        ...p,
        level: 7,
        resources: {
          ...p.resources,
          knownSpells: ['compel'],
          spellSlots: { ...(p.resources.spellSlots ?? {}), 2: 2 },
        },
      };
      return p;
    };

    const crowd = createCombat({
      roller,
      character: mkPaladin(),
      monsters: [{ def: getMonster('hobgoblin') }, { def: getMonster('hobgoblin') }],
    });
    let st = crowd.state;
    let ch = crowd.character;
    for (let i = 0; i < 6; i++) {
      const a = chooseCombatAction(st, ch, 'balanced');
      expect(a.kind === 'cast' && a.spellId === 'compel').toBe(false);
      if (a.kind === 'end-turn') break;
      const r = applyPlannedAction({ roller, state: st, character: ch }, a);
      if (r.state === st && r.character === ch) break;
      st = r.state;
      ch = r.character;
    }
  });
});

describe('auto-battle plays only what the rules allow', () => {
  it('a held fighter ends the turn instead of surging', () => {
    const { state, character } = openFight(makeHero('fighter', 5), ['fire-giant', 'goblin']);
    const held = lockOutActionEconomy(applyParalyze(character, { rounds: 2, saveDC: 99, saveAbility: 'wis' }));
    expect(chooseCombatAction(state, { ...held, hp: { ...held.hp, current: 5 } }).kind).toBe('end-turn');
  });
});

describe('the auto-battle reads what a foe shrugs off', () => {
  const boss = (id: string, patch: object) => {
    _setTestMonster({ ...getMonster('fire-giant'), id, maxHp: 400, resistances: undefined, ...patch });
    return id;
  };
  const SPELLS = {
    wizard: ['fire-bolt', 'void-ray', 'force-lance'],
    druid: ['produce-flame', 'call-lightning'],
    bard: ['vicious-mockery', 'dissonant-whispers'],
  };
  const cast = (
    classId: keyof typeof SPELLS,
    level: number,
    foe: string,
    { knownSpells = SPELLS[classId], ordinary = false } = {},
  ) => {
    const fight = openFight(makeHero(classId, level, { resources: { knownSpells } }), [foe]);
    const combatants = fight.state.combatants.map((c) =>
      c.kind === 'monster' ? { ...c, instance: { ...c.instance, rank: ordinary ? undefined : ('boss' as const) } } : c,
    );
    const action = chooseCombatAction({ ...fight.state, combatants }, fight.character);
    return action.kind === 'cast' ? action.spellId : action.kind;
  };

  it('picks the next best nuke against a foe that resists the biggest one', () => {
    expect(cast('wizard', 10, boss('plain-boss', {}))).toBe('void-ray');
    expect(cast('wizard', 10, boss('grave-boss', { resistances: ['necrotic'] }))).toBe('force-lance');
    expect(cast('wizard', 10, boss('dull-boss', { resistances: ['necrotic', 'force', 'lightning'] }))).toBe('void-ray');
  });

  it('never throws lightning at a foe that takes none', () => {
    expect(cast('druid', 5, boss('plain-boss', {}))).toBe('call-lightning');
    expect(cast('druid', 5, boss('storm-boss', { immunities: ['lightning'] }))).not.toBe('call-lightning');
  });

  it('throws an area spell at a lone boss when that is the best slot it has', () => {
    const knownSpells = ['fire-bolt', 'glacial-cone'];
    expect(cast('wizard', 10, boss('plain-boss', {}), { knownSpells })).toBe('glacial-cone');
    expect(cast('druid', 9, boss('plain-boss', {}), { knownSpells: ['produce-flame', 'ice-storm'] })).toBe('ice-storm');
  });

  it('saves its slots on an ordinary foe', () => {
    expect(cast('wizard', 10, boss('plain-foe', {}), { ordinary: true })).toBe('fire-bolt');
    expect(cast('druid', 5, boss('plain-foe', {}), { ordinary: true })).toBe('produce-flame');
  });

  it('a bard swings its weapon at a foe that shrugs off psychic', () => {
    expect(['vicious-mockery', 'dissonant-whispers']).toContain(cast('bard', 5, boss('plain-boss', {})));
    expect(cast('bard', 5, boss('deaf-boss', { immunities: ['psychic'] }))).toBe('attack');
    expect(cast('bard', 5, boss('stubborn-boss', { resistances: ['psychic'] }))).toBe('attack');
  });
});

describe('a hurt monk in Auto-Battle', () => {
  const plan = (imminent: boolean) => {
    const hero = makeHero('monk', 6);
    const fight = openFight({ ...hero, hp: { ...hero.hp, current: Math.floor(hero.hp.max * 0.4) } }, ['fire-giant'], { seed: 2 });
    const state = patchFoe(fight.state, 0, {
      intent: imminent
        ? { kind: 'windup', actionKind: 'attack', actionName: 'Greatsword', imminent: true }
        : { kind: 'attack', actionKind: 'attack', actionName: 'Greatsword' },
    });
    const character = { ...fight.character, inventory: [] };
    return chooseCombatAction(state, character).kind;
  };

  it('guards against a wound-up blow and keeps punching through the rest', () => {
    expect(plan(true)).toBe('patient-defense');
    expect(plan(false)).toBe('flurry-of-blows');
  });
});

describe('casters in Auto-Battle against a boss', () => {
  const pick = (hero: Character) => {
    const fight = openFight(hero, ['melissan'], { isBoss: true });
    const character = {
      ...fight.character,
      inventory: [],
      resources: hero.resources,
      actionEconomy: { ...fight.character.actionEconomy, bonusActionUsed: true },
    };
    return chooseCombatAction(fight.state, character);
  };

  it('a druid keeps casting in bear form, and claws once the slots are gone', () => {
    const druid = makeHero('druid', 11, { subclassId: 'circle-of-the-moon' });
    const shaped = { ...druid, resources: { ...druid.resources, wildShapeRoundsRemaining: 5 } };
    expect(isWildShaped(shaped)).toBe(true);
    const cast = pick(shaped);
    expect(cast.kind === 'cast' && getSpell(cast.spellId).level).toBeGreaterThanOrEqual(3);
    const spent = { ...shaped, resources: { ...shaped.resources, spellSlots: {} } };
    expect(pick(spent).kind).toBe('attack');
  });

  it('a Valor bard spends its deep slots, and swings once they are gone', () => {
    const bard = makeHero('bard', 11, { subclassId: 'valor' });
    const cast = pick(bard);
    expect(cast.kind).toBe('cast');
    expect(pick({ ...bard, resources: { ...bard.resources, spellSlots: {} } }).kind).toBe('attack');
  });
});
