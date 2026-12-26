import { useEffect, useRef, useSyncExternalStore } from 'react';

// Every open window, oldest first. While there is one, the game must not
// advance on its own (auto-end-turn, auto-battle, monster turns).
const open: HTMLElement[] = [];
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isBlockingModalOpen(): boolean {
  return open.length > 0;
}

/** Re-renders when the first window opens or the last one closes. */
export function useBlockingModalOpen(): boolean {
  return useSyncExternalStore(subscribe, isBlockingModalOpen, isBlockingModalOpen);
}

// Keys belong to the newest window: the shortcuts of the screen behind it stay quiet.
function swallow(e: KeyboardEvent) {
  if (e.key === 'Escape' || open[open.length - 1].contains(e.target as Node)) return;
  e.stopPropagation();
}

/**
 * Makes a mounted window block the game. Attach the ref to its full-screen
 * overlay (with `tabIndex={-1}`): it takes focus, and the page behind stops
 * scrolling, hearing keys and advancing by itself.
 */
export function useInputBlock<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const before = document.activeElement;
    if (!node.contains(before)) node.focus();
    if (open.length === 0) {
      window.addEventListener('keydown', swallow, true);
      window.addEventListener('keyup', swallow, true);
      document.body.style.overflow = 'hidden';
    }
    open.push(node);
    emit();
    return () => {
      open.splice(open.indexOf(node), 1);
      if (open.length === 0) {
        window.removeEventListener('keydown', swallow, true);
        window.removeEventListener('keyup', swallow, true);
        document.body.style.overflow = '';
      }
      if (before instanceof HTMLElement && before.isConnected) before.focus();
      emit();
    };
  }, []);

  return ref;
}
