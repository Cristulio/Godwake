import { beforeEach, describe, expect, it, vi } from 'vitest';

const started: string[] = [];
const finish = new Map<string, (ok: boolean) => void>();

class FakeImage {
  src = '';
  decode() {
    started.push(this.src.replace(/.*\//, ''));
    return new Promise<void>((resolve, reject) => finish.set(this.src.replace(/.*\//, ''), (ok) => (ok ? resolve() : reject(new Error('404')))));
  }
}

let pictures: typeof import('./pictures');
beforeEach(async () => {
  started.length = 0;
  finish.clear();
  vi.stubGlobal('Image', FakeImage);
  vi.resetModules();
  pictures = await import('./pictures');
});

const settle = () => new Promise((r) => setTimeout(r));

describe('loadAhead', () => {
  it('takes a few at a time, in order, and never the same one twice', async () => {
    pictures.loadAhead(['1', '2', '3', '4', '5', '6', '7', '8', '1']);
    expect(started).toEqual(['1', '2', '3', '4']);
    finish.get('2')!(true);
    await settle();
    expect(started.at(-1)).toBe('5');
    pictures.loadAhead(['1', '8']);
    finish.get('1')!(true);
    await settle();
    expect(started.filter((s) => s === '1')).toHaveLength(1);
    expect(started.at(-1)).toBe('8');
  });

  it('puts what is needed now ahead of what was waiting', async () => {
    pictures.loadAhead(['1', '2', '3', '4', '5', '6', 'later']);
    pictures.loadAhead(['now']);
    finish.get('1')!(true);
    await settle();
    expect(started.at(-1)).toBe('now');
  });
});

describe('quiet', () => {
  it('comes once nothing is being fetched ahead', async () => {
    const heavy = vi.fn();
    pictures.loadAhead(['1', '2']);
    void pictures.quiet().then(heavy);
    finish.get('1')!(true);
    await settle();
    expect(heavy).not.toHaveBeenCalled();
    finish.get('2')!(false);
    await settle();
    expect(heavy).toHaveBeenCalled();
  });
});

describe('missingPictures', () => {
  it('never waits for what is behind the words', () => {
    const root = document.createElement('div');
    root.innerHTML = '<img src="/a.webp" data-behind>';
    expect(pictures.missingPictures(root)).toEqual([]);
  });


  it('lists what a screen shows and has not been decoded', async () => {
    const root = document.createElement('div');
    root.innerHTML = '<img src="/a.webp"><svg><image href="/b.png"></image></svg><span class="icon" style="background-image:url(/c.png)"></span>';
    const names = () => pictures.missingPictures(root).map((u) => u.replace(/.*\//, ''));
    expect(names()).toEqual(['a.webp', 'b.png', 'c.png']);
    pictures.loadAhead(['/a.webp', '/b.png']);
    finish.get('a.webp')!(true);
    finish.get('b.png')!(false);
    await settle();
    expect(names()).toEqual(['b.png', 'c.png']);
  });
});
