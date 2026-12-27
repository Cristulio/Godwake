/** jsdom has no Web Audio. This stands in for the parts the engine uses, and remembers what was started. */
class FakeParam {
  value = 0;
  setValueAtTime() {}
  linearRampToValueAtTime() {}
  exponentialRampToValueAtTime() {}
  setTargetAtTime() {}
  cancelScheduledValues() {}
}

class FakeNode {
  gain = new FakeParam();
  pan = new FakeParam();
  frequency = new FakeParam();
  Q = new FakeParam();
  connect(to: unknown) {
    return to;
  }
  disconnect() {}
}

class FakeSource extends FakeNode {
  playbackRate = new FakeParam();
  buffer: unknown = null;
  startedAt = -1;
  endsAt = Infinity;
  onended = () => {};
  /** Stopped by hand, not at its written end. */
  cut = false;
  start(at: number) {
    this.startedAt = at;
    sources.push(this);
  }
  stop(at?: number) {
    this.cut = at === undefined;
    this.endsAt = at ?? 0;
  }
}

export const sources: FakeSource[] = [];

export class FakeAudioContext {
  static live: FakeAudioContext | null = null;
  currentTime = 0;
  sampleRate = 8000;
  state: 'running' | 'suspended' = 'running';
  destination = new FakeNode();
  constructor() {
    FakeAudioContext.live = this;
  }
  createGain = () => new FakeNode();
  createWaveShaper = () => new FakeNode();
  createConvolver = () => new FakeNode();
  createBiquadFilter = () => new FakeNode();
  createStereoPanner = () => new FakeNode();
  createBufferSource = () => new FakeSource();
  createBuffer = (numberOfChannels: number, length: number, sampleRate: number) => ({ numberOfChannels, length, sampleRate, duration: 9, copyToChannel() {} });
  resume = () => Promise.resolve();

  /** Move the clock and let go of what has finished. */
  run(seconds: number) {
    this.currentTime += seconds;
    for (const s of sources) {
      if (s.endsAt > this.currentTime) continue;
      s.endsAt = Infinity;
      s.onended();
    }
  }
}
