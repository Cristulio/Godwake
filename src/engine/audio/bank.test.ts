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
});
