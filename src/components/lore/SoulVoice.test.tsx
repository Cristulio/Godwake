import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SoulVoice } from './SoulVoice';

const LINE = 'You wake.';

describe('SoulVoice', () => {
  it('one click finishes the line, the next one goes on', () => {
    const onDismiss = vi.fn();
    render(<SoulVoice speaker="imoen" context="story" line={LINE} at={{ kind: 'rest', chapter: 1 }} onDismiss={onDismiss} />);
    const unread = () => document.querySelector('.opacity-0')!.textContent;
    expect(unread()).toBe(LINE);
    fireEvent.click(screen.getByRole('dialog'));
    expect(unread()).toBe('');
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ kind: 'boss', chapter: 3 }, 'chapter-clear', 'ch3-boss'],
    [{ chapter: 1 }, 'story', 'ch1-vista'],
    [undefined, 'death', 'fallen'],
  ] as const)('is heard where it happens', (at, context, scene) => {
    render(<SoulVoice speaker="irenicus" context={context} line={LINE} at={at} onDismiss={() => {}} />);
    expect(document.querySelector('[data-scene]')).toHaveAttribute('data-scene', scene);
  });
});
