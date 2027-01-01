import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { CombatScreen } from './CombatScreen';
import { buildPlayerCharacter, presetCreationInput } from '../../engine/character/defaultCharacter';
import { createCombat, isPlayerTurn } from '../../engine/combat';
import { createDiceRoller } from '../../engine/dice';
import { getMonster } from '../../content/monsters';
import { useCharacterStore } from '../../stores/characterStore';
import { useCombatStore } from '../../stores/combatStore';
import { useMetaStore } from '../../stores/metaStore';
import { useSettingsStore } from '../../stores/settingsStore';

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterAll(() => vi.unstubAllGlobals());

function Fight() {
  const character = useCharacterStore((s) => s.character)!;
  const combat = useCombatStore((s) => s.combat)!;
  return <CombatScreen character={character} state={combat} onCombatResolved={() => {}} scene="combat" />;
}

const targets = () => document.querySelectorAll<HTMLElement>('.cast-selectable');
const log = () => useCombatStore.getState().combat!.log.map((l) => l.text).join('\n');
const pressAttack = () => fireEvent.click(document.querySelector('.move-attack')!);

/** A wizard facing two goblins, with Magic Missile chosen and waiting for a target. */
async function choosing() {
  const wizard = buildPlayerCharacter(presetCreationInput('wizard'));
  let seed = 1;
  let start = createCombat({ roller: createDiceRoller(seed), character: wizard, monsters: [{ def: getMonster('goblin') }, { def: getMonster('goblin') }] });
  while (!isPlayerTurn(start.state)) {
    start = createCombat({ roller: createDiceRoller(++seed), character: wizard, monsters: [{ def: getMonster('goblin') }, { def: getMonster('goblin') }] });
  }
  useCharacterStore.setState({ character: wizard });
  useCombatStore.getState().setCombat(start.state);
  render(<Fight />);
  await act(async () => {}); // the pictures arrive
  act(() => void vi.advanceTimersByTime(500)); // and everyone walks in
  fireEvent.click(screen.getByRole('button', { name: /^spells/i }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /magic missile/i }));
  expect(targets()).toHaveLength(2);
}

describe('changing your mind while a spell waits for its target', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    useMetaStore.setState({ hasReincarnated: true });
    useSettingsStore.setState({ autoBattle: false, locale: 'en' });
    await choosing();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    useSettingsStore.setState({ autoBattle: false });
  });

  it('Attack swings the weapon and spends no slot', () => {
    pressAttack();
    fireEvent.click(targets()[0]);
    expect(log()).toMatch(/attacks Goblin/);
    expect(log()).not.toMatch(/Magic Missile/);
  });

  it('Escape puts the choice away', () => {
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(targets()).toHaveLength(0);
    pressAttack();
    fireEvent.click(targets()[0]);
    expect(log()).not.toMatch(/Magic Missile/);
  });

  it('End turn forgets the spell', () => {
    fireEvent.click(screen.getByRole('button', { name: /end turn/i }));
    expect(targets()).toHaveLength(0);
  });

  it('a potion drunk while choosing stays drunk', () => {
    const wizard = useCharacterStore.getState().character!;
    act(() => useCharacterStore.setState({ character: { ...wizard, hp: { ...wizard.hp, current: 1 }, inventory: [...wizard.inventory, { itemId: 'potion-of-healing' }] } }));
    const potions = () => useCharacterStore.getState().character!.inventory.filter((i) => i.itemId === 'potion-of-healing').length;
    const had = potions();
    fireEvent.keyDown(window, { key: 'Escape' });
    pressAttack();
    fireEvent.click(screen.getByRole('button', { name: /^item/i }));
    fireEvent.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: /potion of healing/i })[0]);
    expect(potions()).toBe(had - 1);
    fireEvent.click(targets()[0]);
    expect(log()).toMatch(/attacks Goblin/);
    expect(potions()).toBe(had - 1);
  });

  it('AUTO takes over instead of waiting for a target nobody will pick', () => {
    const before = log().length;
    act(() => useSettingsStore.setState({ autoBattle: true }));
    act(() => vi.advanceTimersByTime(3000));
    expect(log().length).toBeGreaterThan(before);
  });
});
