import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { useScreenStore } from './stores/screenStore';

const calls: string[] = [];
vi.mock('./engine/audio', async (original) => ({
  ...(await original<typeof import('./engine/audio')>()),
  playMusic: (id: string) => calls.push(id),
  stopMusic: () => calls.push('stop'),
}));

describe('music between screens', () => {
  afterEach(() => useScreenStore.setState({ screen: 'title' }));

  it('is still asked for after a screen that had to load has taken over', async () => {
    render(<App />);
    expect(calls).toEqual(['title_theme']);
    act(() => useScreenStore.setState({ screen: 'codex' }));
    await vi.waitFor(() => expect(calls.at(-1)).toBe('library_theme'), { timeout: 15_000 });
    await act(() => new Promise((done) => setTimeout(done, 200)));
    expect(calls).toEqual(['title_theme', 'stop', 'library_theme']);
  }, 20_000);
});
