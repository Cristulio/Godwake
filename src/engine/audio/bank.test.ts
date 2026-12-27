import { afterEach, describe, expect, it, vi } from 'vitest';
import { Bank } from './bank';
import type { Order } from './maker';

/** Answers only when told to, in the order it was asked. */
class FakeWorker {
  static live: FakeWorker;
  readonly asked: Order[] = [];
  onmessage: (e: { data: unknown }) => void = () => {};
  onerror: () => void = () => {};
  constructor() {
    FakeWorker.live = this;
  }
  postMessage(order: Order) {
    this.asked.push(order);
  }
  terminate() {}
}

describe('Bank', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('serves a sound wanted now before the music, and the music before the stock', () => {
    vi.stubGlobal('Worker', FakeWorker);
    const bank = new Bank();
    const got: string[] = [];
    const ask = (order: Order, need: 'now' | 'music' | 'stock') => bank.ask(order, need, () => got.push(order.join('/')));
    ask(['fx', 'coin'], 'stock');
    ask(['fx', 'loot'], 'stock');
    ask(['fx', 'block'], 'stock');
    ask(['zone', 'piano:52:0'], 'music');
    ask(['fx', 'ui_click'], 'now');
    ask(['fx', 'block'], 'now');
    for (let i = 0; i < 5; i++) FakeWorker.live.onmessage({ data: [] });
    expect(got).toEqual(['fx/coin', 'fx/loot', 'fx/block', 'fx/block', 'fx/ui_click', 'zone/piano:52:0']);
  });

  it('forgets the music of a screen that is gone', () => {
    vi.stubGlobal('Worker', FakeWorker);
    const bank = new Bank();
    for (const pitch of [40, 43, 46, 49]) bank.ask(['zone', `piano:${pitch}:0`], 'music', () => {});
    bank.drop('music');
    bank.ask(['score', 'hub_theme'], 'music', () => {});
    for (let i = 0; i < 3; i++) FakeWorker.live.onmessage({ data: [] });
    expect(FakeWorker.live.asked.map((o) => o[1])).toEqual(['piano:40:0', 'piano:43:0', 'hub_theme']);
  });

  it('does the work itself when the worker fails', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const bank = new Bank();
    const made = new Promise((done) => bank.ask(['zone', 'stick:60:0'], 'music', done));
    FakeWorker.live.onerror();
    expect(await made).toMatchObject([{ sampleRate: 32000 }]);
  });

  describe('with orders that cannot be made', () => {
    const broken = ['score', 'no_such_theme'] as unknown as Order;
    const alsoBroken = ['score', 'nor_this_one'] as unknown as Order;

    it('goes on with the rest, in the same worker', () => {
      vi.stubGlobal('Worker', FakeWorker);
      const bank = new Bank();
      const heard = vi.fn();
      const good = vi.fn();
      bank.ask(broken, 'music', heard);
      bank.ask(alsoBroken, 'music', heard);
      bank.ask(['fx', 'coin'], 'stock', good);
      const worker = FakeWorker.live;
      worker.onmessage({ data: null });
      worker.onmessage({ data: null });
      worker.onmessage({ data: [] });
      expect(good).toHaveBeenCalledWith([]);
      expect(heard).not.toHaveBeenCalled();
      expect(FakeWorker.live).toBe(worker);
    });

    it('goes on with the rest when there is no worker', async () => {
      vi.stubGlobal('Worker', undefined);
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const bank = new Bank();
      const heard = vi.fn();
      bank.ask(broken, 'music', heard);
      bank.ask(alsoBroken, 'music', heard);
      const made = await new Promise((done) => bank.ask(['zone', 'stick:60:0'], 'stock', done));
      expect(made).toMatchObject([{ sampleRate: 32000 }]);
      expect(heard).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledTimes(2);
      error.mockRestore();
    });

    it('goes on with the rest when whoever asked chokes on the answer', () => {
      vi.stubGlobal('Worker', FakeWorker);
      const bank = new Bank();
      bank.ask(['fx', 'coin'], 'stock', () => {
        throw new Error('no memory');
      });
      bank.ask(['fx', 'loot'], 'stock', () => {});
      bank.ask(['fx', 'block'], 'stock', () => {});
      expect(() => FakeWorker.live.onmessage({ data: [] })).toThrow('no memory');
      expect(FakeWorker.live.asked.map((o) => o[1])).toEqual(['coin', 'loot', 'block']);
    });
  });

  it('answers from the worker even when an order throws', async () => {
    const posted: unknown[] = [];
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const page: { onmessage?: (e: { data: Order }) => void; postMessage: (made: unknown) => void } = { postMessage: (made) => posted.push(made) };
    vi.stubGlobal('self', page);
    await import('./bank.worker');
    page.onmessage!({ data: ['score', 'no_such_theme'] as unknown as Order });
    page.onmessage!({ data: ['zone', 'stick:60:0'] });
    expect(posted).toMatchObject([null, [{ sampleRate: 32000 }]]);
    error.mockRestore();
  });
});
