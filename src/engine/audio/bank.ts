import type { Made, Order } from './maker';

/** Who waits decides the turn: a sound wanted this instant, then the music, then the stock. */
export type Need = 'now' | 'music' | 'stock';
const TURNS: Need[] = ['now', 'music', 'stock'];

interface Job {
  order: Order;
  need: Need;
  sent: boolean;
  done: Array<(made: never) => void>;
}

/** Orders in the worker at once: one being made, one waiting so it never idles. */
const IN_FLIGHT = 2;

/**
 * Gets sounds made off the main thread. Only two orders are ever handed over,
 * so a new screen's music never queues behind the last one's.
 */
export class Bank {
  private readonly jobs = new Map<string, Job>();
  private readonly flying: Job[] = [];
  private worker: Worker | null | undefined;
  private local: Promise<typeof import('./maker')> | undefined;

  ask<O extends Order>(order: O, need: Need, done: (made: Made<O>) => void): void {
    const key = order.join('/');
    const known = this.jobs.get(key);
    if (known) {
      known.done.push(done);
      if (TURNS.indexOf(need) < TURNS.indexOf(known.need)) known.need = need;
    } else {
      this.jobs.set(key, { order, need, sent: false, done: [done] });
    }
    this.pump();
  }

  /** Forget what hasn't been started for this need. */
  drop(need: Need): void {
    for (const [key, job] of this.jobs) if (job.need === need && !job.sent) this.jobs.delete(key);
  }

  private pump(): void {
    while (this.flying.length < IN_FLIGHT) {
      const waiting = [...this.jobs.values()].filter((j) => !j.sent);
      const job = TURNS.map((need) => waiting.find((j) => j.need === need)).find(Boolean);
      if (!job) return;
      job.sent = true;
      this.flying.push(job);
      this.hand(job);
    }
  }

  private hand(job: Job): void {
    if (this.worker === undefined) this.worker = this.hire();
    if (this.worker) {
      this.worker.postMessage(job.order);
      return;
    }
    this.local ??= import('./maker');
    this.local.then(
      ({ attempt }) => setTimeout(() => this.deliver(job, attempt(job.order)), 0),
      () => {
        this.local = undefined;
        this.deliver(job, null);
      },
    );
  }

  private hire(): Worker | null {
    if (typeof Worker === 'undefined') return null;
    const worker = new Worker(new URL('./bank.worker.ts', import.meta.url), { type: 'module' });
    // The worker answers in the order it was asked.
    worker.onmessage = ({ data }: MessageEvent<Made | null>) => this.deliver(this.flying[0], data);
    // A browser that won't start the worker still gets its music, made on this thread.
    worker.onerror = () => {
      worker.terminate();
      this.worker = null;
      this.flying.forEach((job) => this.hand(job));
    };
    return worker;
  }

  /** Null means it couldn't be made: whoever asked hears nothing, and may ask again. */
  private deliver(job: Job, made: Made | null): void {
    this.flying.splice(this.flying.indexOf(job), 1);
    this.jobs.delete(job.order.join('/'));
    try {
      if (made) job.done.forEach((done) => done(made as never));
    } finally {
      this.pump();
    }
  }
}
