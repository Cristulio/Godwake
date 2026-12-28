import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { presetCreationInput } from '../../engine/character/defaultCharacter';
import { t } from '../../i18n';
import { useGameStore } from '../../stores/gameStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { SettingsModal } from './SettingsModal';

const game = () => useGameStore.getState();
const play = (classId: 'fighter' | 'wizard') => {
  game().startNewGame(classId);
  game().commitCharacterCreation(presetCreationInput(classId));
};
const press = (key: string) => fireEvent.click(screen.getAllByRole('button', { name: t(key) })[0]);

beforeEach(() => {
  localStorage.clear();
  useSettingsStore.setState({ locale: 'en', stripes: false });
});

describe('save files', () => {
  it('bring back the game that was saved', async () => {
    const files: Blob[] = [];
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: (b: Blob) => (files.push(b), 'blob:x'), revokeObjectURL: () => {} }));
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    play('fighter');
    render(<SettingsModal onClose={() => {}} />);
    fireEvent.click(screen.getByRole('tab', { name: t('ui.settings.tabSave') }));
    press('ui.settings.toFile');
    expect(files).toHaveLength(1);

    play('wizard');
    const picker = screen.getByLabelText(t('ui.settings.fromFile'));
    fireEvent.change(picker, { target: { files: [new File([await files[0].text()], 'godwake.json')] } });
    await screen.findByText(t('ui.settings.fileConfirm'));
    expect(game().character?.classId).toBe('wizard');
    fireEvent.click(screen.getAllByRole('button', { name: t('ui.common.load') }).at(-1)!);
    await waitFor(() => expect(game().character?.classId).toBe('fighter'));
  });

  it('leave the game alone when the file is something else', async () => {
    play('fighter');
    render(<SettingsModal onClose={() => {}} />);
    fireEvent.click(screen.getByRole('tab', { name: t('ui.settings.tabSave') }));
    fireEvent.change(screen.getByLabelText(t('ui.settings.fromFile')), { target: { files: [new File(['a shopping list'], 'list.json')] } });
    await screen.findByText(t('ui.settings.fileConfirm'));
    fireEvent.click(screen.getAllByRole('button', { name: t('ui.common.load') }).at(-1)!);
    await screen.findByText(t('ui.settings.importFailed'));
    expect(game().character?.classId).toBe('fighter');
  });
});

it('the stripes are off until someone asks for them', () => {
  render(<SettingsModal onClose={() => {}} />);
  fireEvent.click(screen.getByRole('tab', { name: t('ui.settings.tabGameplay') }));
  expect(useSettingsStore.getState().stripes).toBe(false);
  press('ui.settings.on');
  expect(useSettingsStore.getState().stripes).toBe(true);
});
