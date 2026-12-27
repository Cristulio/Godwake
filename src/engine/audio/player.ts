import type { Track, Voice } from './score/song';
import type { ZoneKey } from './synth/instruments';

export interface Sample {
  buffer: AudioBuffer;
  loop?: [number, number];
}

/** No arrangement asks for this many; it is the ceiling if one ever does. */
export const MAX_VOICES = 72;

/** Below this the ear has let go of a note. */
const SILENT = 0.0001;

/**
 * Plays one track on a loop. Notes are handed to the audio clock ahead of time
 * by `fill`, so a busy page never makes the music stumble.
 */
export class TrackPlayer {
  /** Boss fights: how many extra layers are in. */
  layers = 0;
  private readonly ctx: BaseAudioContext;
  private readonly track: Track;
  private readonly samples: ReadonlyMap<ZoneKey, Sample>;
  private readonly strips: AudioNode[];
  private readonly room: ConvolverNode;
  private readonly mix: BiquadFilterNode;
  private readonly live = new Set<AudioBufferSourceNode>();
  /** Context time at which the current pass of the loop began. */
  private origin: number;
  private next: number;

  constructor(ctx: BaseAudioContext, out: AudioNode, track: Track, samples: ReadonlyMap<ZoneKey, Sample>, impulse: AudioBuffer, at: number, from: number) {
    this.ctx = ctx;
    this.track = track;
    this.samples = samples;
    this.origin = at - from;
    this.next = track.voices.findIndex((v) => v.t >= from - 0.03);
    if (this.next < 0) this.next = track.voices.length;

    // The whole track leans a little: less weight under the drums, a little more air over the bows.
    this.mix = ctx.createBiquadFilter();
    this.mix.type = 'lowshelf';
    this.mix.frequency.value = 130;
    this.mix.gain.value = -2.5;
    const air = ctx.createBiquadFilter();
    air.type = 'highshelf';
    air.frequency.value = 5000;
    air.gain.value = 4;
    this.mix.connect(air).connect(out);

    this.room = ctx.createConvolver();
    this.room.normalize = false;
    this.room.buffer = impulse;
    this.room.connect(this.mix);
    const send = ctx.createBiquadFilter();
    send.type = 'highpass';
    send.frequency.value = 170;
    send.connect(this.room);

    const sends = new Map<string, AudioNode>();
    this.strips = track.strips.map(({ pan, wet }) => {
      const key = `${pan}/${wet}`;
      const known = sends.get(key);
      if (known) return known;
      const strip = ctx.createStereoPanner();
      strip.pan.value = Math.max(-1, Math.min(1, pan));
      strip.connect(this.mix);
      const amount = ctx.createGain();
      amount.gain.value = wet;
      strip.connect(amount).connect(send);
      sends.set(key, strip);
      return strip;
    });
  }

  /** Where the music stands, in seconds from the top of the track. */
  position(): number {
    const { length } = this.track;
    return (((this.ctx.currentTime - this.origin) % length) + length) % length;
  }

  /** Schedule every note up to the given context time. */
  fill(until: number): void {
    const { voices, length } = this.track;
    for (;;) {
      if (this.next >= voices.length) {
        this.next = 0;
        this.origin += length;
      }
      const v = voices[this.next];
      const t = this.origin + v.t;
      if (t >= until) return;
      this.next++;
      // A tab that slept wakes up late: what is past is past.
      if (t < this.ctx.currentTime - 0.05 || v.layer > this.layers || this.live.size >= MAX_VOICES) continue;
      this.play(v, t);
    }
  }

  stop(): void {
    for (const src of this.live) src.stop();
    this.live.clear();
    for (const s of this.strips) s.disconnect();
    this.room.disconnect();
    this.mix.disconnect();
  }

  private play(v: Voice, t: number): void {
    const sample = this.samples.get(v.zone);
    if (!sample) return;
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = sample.buffer;
    if (v.slide) {
      src.playbackRate.setValueAtTime(v.slide[0], t);
      src.playbackRate.linearRampToValueAtTime(v.rate, t + v.slide[1]);
    } else {
      src.playbackRate.value = v.rate;
    }
    let end = t + v.len + v.release;
    if (sample.loop) {
      src.loop = true;
      [src.loopStart, src.loopEnd] = sample.loop;
    } else {
      end = Math.min(end, t + sample.buffer.duration / v.rate);
    }

    const amp = ctx.createGain();
    const g = amp.gain;
    const release = Math.min(end, t + v.len);
    if (v.attack > 0) {
      g.setValueAtTime(0, t);
      g.linearRampToValueAtTime(v.swell ? v.gain * 0.72 : v.gain, t + v.attack);
    } else {
      g.setValueAtTime(v.gain, t);
    }
    if (v.swell) {
      g.linearRampToValueAtTime(v.gain, t + Math.max(v.attack + 0.02, v.len * 0.55));
      g.linearRampToValueAtTime(v.gain * 0.78, release);
    } else {
      g.setValueAtTime(v.gain, Math.max(t + v.attack, release));
    }
    if (end > release + 0.005) {
      g.exponentialRampToValueAtTime(Math.max(SILENT, v.gain * 0.06), release + (end - release) * 0.65);
      g.linearRampToValueAtTime(0, end);
    }

    const strip = this.strips[v.strip];
    if (v.cutoff) {
      const tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.Q.value = 0.5;
      if (v.bloom) {
        tone.frequency.setValueAtTime(v.cutoff * 0.35, t);
        tone.frequency.linearRampToValueAtTime(v.cutoff, t + v.bloom);
      } else {
        tone.frequency.value = v.cutoff;
      }
      src.connect(tone).connect(amp).connect(strip);
      src.onended = () => {
        this.live.delete(src);
        src.disconnect();
        tone.disconnect();
        amp.disconnect();
      };
    } else {
      src.connect(amp).connect(strip);
      src.onended = () => {
        this.live.delete(src);
        src.disconnect();
        amp.disconnect();
      };
    }
    src.start(t);
    src.stop(end + 0.01);
    this.live.add(src);
  }
}
