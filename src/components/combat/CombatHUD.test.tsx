import { makeHero, openFight, patchFoe } from '../../test/fight';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CombatHUD } from './CombatHUD';
import { createCharacter, STANDARD_ARRAY } from '../../engine/character/initialize';
import { applyLevelUp } from '../../engine/character/leveling';
import { critRange } from '../../engine/character/derived';
import type { Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import type { ClassId } from '../../schemas/ids';

function makeChar(classId: ClassId, overrides: Partial<Character> = {}): Character {
  // Standard array assigned with class-appropriate priority.
  const base = createCharacter({
    id: `hud-${classId}`,
    name: 'Test',
    raceId: 'human',
    classId,
    baseAbilityScores:
      classId === 'fighter'
        ? {
            str: STANDARD_ARRAY[0],
            dex: STANDARD_ARRAY[2],
            con: STANDARD_ARRAY[1],
            int: STANDARD_ARRAY[5],
            wis: STANDARD_ARRAY[3],
            cha: STANDARD_ARRAY[4],
          }
        : classId === 'rogue'
          ? {
              str: STANDARD_ARRAY[5],
              dex: STANDARD_ARRAY[0],
              con: STANDARD_ARRAY[2],
              int: STANDARD_ARRAY[3],
              wis: STANDARD_ARRAY[4],
              cha: STANDARD_ARRAY[1],
            }
          : {
              str: STANDARD_ARRAY[5],
              dex: STANDARD_ARRAY[3],
              con: STANDARD_ARRAY[2],
              int: STANDARD_ARRAY[0],
              wis: STANDARD_ARRAY[1],
              cha: STANDARD_ARRAY[4],
            },
    skillProficiencies:
      classId === 'fighter'
        ? ['athletics', 'intimidation']
        : classId === 'rogue'
          ? ['stealth', 'sleight-of-hand']
          : ['arcana', 'history'],
  });
  return { ...base, ...overrides };
}

function emptyState(overrides: Partial<CombatState> = {}): CombatState {
  return {
    combatants: [],
    turnOrder: [],
    currentTurnIndex: 0,
    round: 1,
    log: [],
    status: 'active',
    attackEventCounter: 0,
    playerHasAttacked: false,
    playerAttacksThisTurn: 0,
    ...overrides,
  };
}

/** The line of the panel that carries this name. */
const row = (name: string | RegExp) => screen.getByText(name).closest('.hud-row') as HTMLElement;

describe('CombatHUD', () => {
  it('shows core vitals (HP / AC) for any class', () => {
    const c = makeChar('fighter');
    render(<CombatHUD character={c} state={emptyState()} />);
    expect(screen.getByText(/HP\s+\d+\/\d+/)).toBeInTheDocument();
    expect(document.querySelector('.combat-hud')).toHaveTextContent(/AC\s*\d+/);
    // SPD is gone — speed is inert in a non-positional engine.
    expect(screen.queryByText(/SPD/)).not.toBeInTheDocument();
  });

  it('shows no Action Surge on the panel: it lives on its button', () => {
    const f = makeChar('fighter');
    render(<CombatHUD character={f} state={emptyState()} />);
    expect(screen.queryByText(/Action Surge/i)).toBeNull();
  });


  it('says whether the next hit is a Sneak Attack', () => {
    const { state: opening, character } = openFight(makeHero('rogue'), ['goblin']);
    const rogue = { ...character, nextAttackAdvantage: false, equipped: { ...character.equipped, mainHand: { itemId: 'rapier' } } };
    const later = { ...opening, playerHasAttacked: true };
    const hurt = patchFoe(later, 0, { hp: { current: 3, max: 7, temp: 0 } });
    const says = (c: Character, state: CombatState, word: string) => {
      const { unmount } = render(<CombatHUD character={c} state={state} />);
      expect(row('Sneak Attack')).toHaveTextContent(word);
      unmount();
    };
    says(rogue, opening, 'Ready');
    says(rogue, later, 'Not yet');
    says({ ...rogue, nextAttackAdvantage: true }, later, 'Ready');
    says({ ...rogue, equipped: { ...rogue.equipped, mainHand: { itemId: 'dagger' } } }, later, 'Ready');
    says(rogue, hurt, 'Ready');
    says(rogue, { ...hurt, sneakAttackUsedThisTurn: true }, 'Used');
  });

  it('Rogue L5+ surfaces Uncanny Dodge reaction', () => {
    let r = makeChar('rogue');
    for (let i = 0; i < 4; i++) r = applyLevelUp(r);
    render(<CombatHUD character={r} state={emptyState()} />);
    expect(row('Uncanny Dodge')).toHaveTextContent('Ready');
  });

  it('Wizard L1 shows two L1 slot dots and ATK/DC', () => {
    const w = makeChar('wizard');
    render(<CombatHUD character={w} state={emptyState()} />);
    expect(screen.getByRole('note', { name: 'Level 1' }).querySelectorAll('.hud-pip')).toHaveLength(2);
    expect(row('Spells')).toHaveTextContent(/DC \d+, \+\d+ to hit/);
  });

  it('Wizard with active Mage Armor shows buff pill', () => {
    const w: Character = {
      ...makeChar('wizard'),
      resources: {
        ...makeChar('wizard').resources,
        mageArmorActive: true,
      },
    };
    render(<CombatHUD character={w} state={emptyState()} />);
    expect(screen.getByText(/Mage Armor/i)).toBeInTheDocument();
  });

  it('shows the gift and the blessings of this life', () => {
    const c: Character = { ...makeChar('fighter'), blessings: ['argus-aegis'], gift: 'glassbone' };
    render(<CombatHUD character={c} state={emptyState()} />);
    expect(screen.getByLabelText("Argus's Aegis")).toBeInTheDocument();
    expect(screen.getByLabelText('Glassbone')).toBeInTheDocument();
  });

  it('telegraphs the readied boss-intel edge — Set while the opener is live, Spent once struck', () => {
    const bossCombatant = {
      kind: 'monster' as const,
      id: 'm1',
      instance: {
        id: 'm1',
        defId: 'duergar-ilyich',
        displayName: 'Karzok',
        hp: { current: 40, max: 40, temp: 0 },
        ac: 14,
        acRevealed: false,
        conditions: [],
        actionEconomy: { actionUsed: false, bonusActionUsed: false, reactionUsed: false },
      },
    };
    const state = emptyState({ combatants: [bossCombatant] });

    const armed: Character = {
      ...makeChar('fighter'),
      bossIntel: { 'duergar-ilyich': 'weak-spot' },
      nextAttackAdvantage: true,
    };
    const { rerender } = render(<CombatHUD character={armed} state={state} />);
    expect(screen.getByText(/Weak Spot/i)).toBeInTheDocument();
    expect(row(/Weak Spot/)).toHaveTextContent('Ready');

    const spent: Character = { ...armed, nextAttackAdvantage: false };
    rerender(<CombatHUD character={spent} state={state} />);
    expect(row(/Weak Spot/)).toHaveTextContent('Used');
  });

  it('does not telegraph a boss edge readied against a foe absent from this fight', () => {
    const c: Character = {
      ...makeChar('fighter'),
      bossIntel: { 'asylum-director': 'battle-plan' },
      nextAttackAdvantage: true,
    };
    render(<CombatHUD character={c} state={emptyState()} />);
    expect(screen.queryByText(/Battle Plan/i)).toBeNull();
  });

  it('surfaces the LIVE crit-range chip reflecting critRange low end when widened', () => {
    const base = makeChar('fighter');
    const c: Character = {
      ...base,
      permanentBonuses: { ...base.permanentBonuses, critRange: 5 },
    };
    const band = critRange(c);
    expect(band.length).toBeGreaterThan(1);
    const low = band[0]; // base 20 - 5 = 15
    render(<CombatHUD character={c} state={emptyState()} />);
    expect(row('Critical')).toHaveTextContent(`${low}-20`);
  });

  it('every caster sees spell slots, not only the Wizard', () => {
    for (const classId of ['wizard', 'druid', 'bard'] as const) {
      const { unmount } = render(<CombatHUD character={makeChar(classId)} state={emptyState()} />);
      expect(screen.getByRole('note', { name: 'Level 1' }).querySelectorAll('.hud-pip-on').length).toBeGreaterThan(0);
      unmount();
    }
  });

  it('hides the crit chip when the range is the default 20-only', () => {
    const c = makeChar('fighter');
    expect(critRange(c).length).toBe(1);
    render(<CombatHUD character={c} state={emptyState()} />);
    expect(screen.queryByText('Critical')).toBeNull();
  });

  it('Monk shows how much Ki is left as it is spent', () => {
    let m = makeChar('monk');
    m = applyLevelUp(m); // L2
    m = applyLevelUp(m); // L3 → 3 Ki max
    const partial: Character = {
      ...m,
      resources: { ...m.resources, kiPointsRemaining: 2 },
    };
    const { rerender } = render(<CombatHUD character={partial} state={emptyState()} />);
    expect(screen.getByText('Ki')).toBeInTheDocument();
    expect(row('Ki')).toHaveTextContent('2/3');

    const drained: Character = { ...m, resources: { ...m.resources, kiPointsRemaining: 0 } };
    rerender(<CombatHUD character={drained} state={emptyState()} />);
    expect(row('Ki')).toHaveTextContent('0/3');
  });

  it('Non-monks never show a Ki section', () => {
    for (const classId of ['fighter', 'rogue', 'wizard'] as const) {
      const { unmount } = render(
        <CombatHUD character={makeChar(classId)} state={emptyState()} />,
      );
      expect(screen.queryByText('Ki')).toBeNull();
      unmount();
    }
  });

  it('Shows status condition pill when held / paralyzed', () => {
    const c: Character = {
      ...makeChar('fighter'),
      conditions: [{ name: 'paralyzed', duration: { kind: 'rounds', value: 2 } }],
    };
    render(<CombatHUD character={c} state={emptyState()} />);
    expect(screen.getAllByText(/paralyzed/i).length).toBeGreaterThan(0);
  });
});
