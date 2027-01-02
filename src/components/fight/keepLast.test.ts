import { afterEach, describe, expect, it, vi } from 'vitest';
import { keepLast, patiently } from './keepLast';

describe('what is kept in memory', () => {
  it('is the last few things asked for, and the oldest is made again', async () => {
    const made: string[] = [], keep = keepLast<string>(2);
    const ask = (key: string) => keep(key, () => (made.push(key), Promise.resolve(key)));
    for (const key of ['a', 'b', 'a', 'c', 'a', 'b']) await ask(key);
    expect(made).toEqual(['a', 'b', 'c', 'b']);
  });

  it('does not include what failed', async () => {
    const keep = keepLast<string>(2);
    await expect(keep('a', () => Promise.reject(new Error('no')))).rejects.toThrow('no');
    await expect(keep('a', () => Promise.resolve('yes'))).resolves.toBe('yes');
  });
});

describe('a download that fails', () => {
  afterEach(() => vi.useRealTimers());

  it('is tried four times, 1, 3 and 8 seconds apart, and then given up', async () => {
    vi.useFakeTimers();
    const at: number[] = [], began = Date.now();
    const end = patiently(() => (at.push((Date.now() - began) / 1000), Promise.reject(new Error('down')))).catch((e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(await end).toBe('down');
    expect(at).toEqual([0, 1, 4, 12]);
  });

  it('is over as soon as it works', async () => {
    vi.useFakeTimers();
    let n = 0;
    const end = patiently(() => (++n < 2 ? Promise.reject(new Error('down')) : Promise.resolve(n)));
    await vi.advanceTimersByTimeAsync(1000);
    expect(await end).toBe(2);
  });
});
