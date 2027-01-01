import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CharacterCreationScreen } from './CharacterCreationScreen';
import { useGameStore } from '../../stores/gameStore';
import { useMetaStore } from '../../stores/metaStore';
import { getClass } from '../../content/classes';
import { computeAC } from '../../engine/character/derived';
import { buildPlayerCharacter, presetCreationInput } from '../../engine/character/defaultCharacter';

function resetStore() {
  // No existing character = first-life creation (commit → intro), not a swap.
  useGameStore.setState({
    screen: 'character-creation',
    character: null,
    delve: null,
    combat: null,
    introSeen: false,
    hasReincarnated: false,
    deathCount: 0,
  });
  // originClass is write-once and renownSpent paces the class ladder — both live
  // in the metaStore (a singleton across tests in this file). Clear them so each
  // first-creation case starts from a fresh, unspent soul.
  useMetaStore.setState({ originClass: null, renownSpent: 0 });
}

describe('CharacterCreationScreen — selection', () => {
  beforeEach(resetStore);

  const pick = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
  const begin = () => fireEvent.click(screen.getByRole('button', { name: /^begin as/i }));

  it('offers the three starters, and none of the others', () => {
    render(<CharacterCreationScreen />);
    for (const name of ['Fighter', 'Wizard', 'Ranger']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    for (const name of ['Barbarian', 'Rogue', 'Druid', 'Monk', 'Bard', 'Paladin']) expect(screen.queryByRole('button', { name })).toBeNull();
  });

  it('names only the next hero to unlock and leaves the rest as shapes', () => {
    render(<CharacterCreationScreen />);
    expect(screen.getByText(/barbarian joins after spending 200 more renown/i)).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'Locked hero' })).toHaveLength(5);
  });

  it('counts down the renown left to the next hero on a swap', () => {
    useGameStore.setState({ character: buildPlayerCharacter(presetCreationInput('wizard')) });
    useMetaStore.setState({ originClass: 'wizard', renownSpent: 40 });
    render(<CharacterCreationScreen />);
    expect(screen.getByRole('button', { name: 'Wizard' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Fighter' })).toBeInTheDocument();
    expect(screen.getByText(/ranger joins after spending 60 more renown/i)).toBeInTheDocument();
  });

  it('starts with a hero picked, ready to go', () => {
    render(<CharacterCreationScreen />);
    expect(screen.getByRole('button', { name: 'Begin as Sir Brick' })).toBeEnabled();
    expect(screen.queryByText(/skills/i)).toBeNull();
  });

  it.each([
    ['Fighter', 'fighter', 'Sir Brick'],
    ['Wizard', 'wizard', 'Veyra Ash'],
    ['Ranger', 'ranger', 'Faelar Quill'],
  ] as const)('%s starts from its fixed build and anchors the unlock order', (label, id, name) => {
    render(<CharacterCreationScreen />);
    pick(label);
    begin();
    const char = useGameStore.getState().character!;
    const preset = getClass(id).preset!;
    expect(char).toMatchObject({ name, classId: id, raceId: preset.recommendedRaceId, baseAbilityScores: buildPlayerCharacter(presetCreationInput(id)).baseAbilityScores, skillProficiencies: [] });
    expect(useGameStore.getState().originClass).toBe(id);
  });

  it('tells how a hero plays with its real HP and armor, and keeps the abilities for whoever asks', () => {
    render(<CharacterCreationScreen />);
    pick('Wizard');
    const hero = buildPlayerCharacter(presetCreationInput('wizard'));
    const card = screen.getByRole('heading', { name: hero.name }).closest('.card')!;
    expect(card.textContent).toContain(`${hero.hp.max} HP`);
    expect(card.textContent).toContain(`${computeAC(hero)} Armor`);
    expect(screen.queryByText('Intelligence')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Abilities and gear' }));
    expect(screen.getByText('Intelligence')).toBeInTheDocument();
  });
});
