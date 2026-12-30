import { Bank } from './bank';
import { SFX_IDS, type MusicId, type SfxId } from './ids';
import { TrackPlayer, type Sample } from './player';
import type { Track } from './score/song';
import type { Zone, ZoneKey } from './synth/instruments';
import type { SpaceId } from './synth/reverb';

/** Notes are handed to the clock this far ahead. Browsers slow a hidden tab's timers to one second. */
const AHEAD_S = 1.6;
const TICK_MS = 250;
/** The music starts once this much of it has its sounds; the rest is made while it plays. */
const HEADSTART_S = 5;
const FADE_S = 1.3;
/** A screen that hands over to the next stops its music for an instant. Wait this long before believing it. */
const HANDOVER_MS = 140;
/** Instrument samples kept in memory. A full arrangement needs about half of it. */
const SAMPLE_BYTES = 64e6;

const MAX_EFFECTS = 16;
const REPEAT_S = 0.03;
/** An effect that had to be made first is dropped if it comes later than this. */
const LATE_MS = 160;

/** Cues with a tune of their own, and the seconds the music steps back for them. */
const STINGS: Partial<Record<SfxId, number>> = {
  level_up_sting: 1.3,
  victory_sting: 1.5,
  death_sting: 2.1,
  reincarnation_sting: 2.2,
  boss_intro: 1.7,
};

interface Rig {
  ctx: AudioContext;
  master: GainNode;
  sfx: GainNode;
  music: GainNode;
  /** Where the music steps back under a sting. */
  duck: GainNode;
}

interface Playing {
  id: MusicId;
  track: Track;
  player: TrackPlayer;
  fade: GainNode;
}

/** Straight up to 0.8, then bending: a pile of blows rounds off instead of cracking. Reads -2..2. */
function softCeiling(): Float32Array<ArrayBuffer> {
  const n = 2001;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 4 - 2;
    const a = Math.abs(x);
    curve[i] = Math.sign(x) * (a < 0.8 ? a : 0.8 + 0.19 * Math.tanh((a - 0.8) / 0.19));
  }
  return curve;
}

export class AudioEngine {
  private rig: Rig | null = null;
  private readonly bank: Pick<Bank, 'ask' | 'drop'>;
  private readonly samples = new Map<ZoneKey, Sample>();
  private readonly tracks = new Map<MusicId, Track>();
  private readonly rooms = new Map<SpaceId, AudioBuffer>();
  private readonly effects = new Map<SfxId, AudioBuffer[]>();
  private readonly lastHeard = new Map<SfxId, { at: number; take: number }>();
  /** Where each track was left, so that it comes back at its next section and not always at bar one. */
  private readonly places = new Map<MusicId, number>();
  private sounding = 0;

  private wanted: MusicId | null = null;
  private playing: Playing | null = null;
  private intensity = 0;
  /** Counts requests for music: an answer to an older one is ignored. */
  private turn = 0;
  private leaving: ReturnType<typeof setTimeout> | undefined;
  private ticker: ReturnType<typeof setInterval> | undefined;
  private autoResumeAttached = false;

  private volumes = { master: 0.7, sfx: 1, music: 0.35, muted: false };

  constructor(bank: Pick<Bank, 'ask' | 'drop'>) {
    this.bank = bank;
  }

  private open(): Rig | null {
    if (this.rig) return this.rig;
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext as typeof AudioContext | undefined;
    if (!AC) return null;
    let ctx: AudioContext;
    try {
      ctx = new AC();
    } catch {
      return null;
    }
    const gain = () => ctx.createGain();
    const rig: Rig = { ctx, master: gain(), sfx: gain(), music: gain(), duck: gain() };
    const half = gain();
    half.gain.value = 0.5;
    const ceiling = ctx.createWaveShaper();
    ceiling.curve = softCeiling();
    rig.duck.connect(rig.music).connect(rig.master);
    rig.sfx.connect(rig.master);
    rig.master.connect(half).connect(ceiling).connect(ctx.destination);
    this.rig = rig;
    rig.master.gain.value = this.volumes.muted ? 0 : this.volumes.master;
    rig.sfx.gain.value = this.volumes.sfx;
    rig.music.gain.value = this.volumes.music;
    for (const id of SFX_IDS) this.stock(id, 'stock');
    return rig;
  }

  setVolumes(v: { master: number; sfx: number; music: number; muted: boolean }): void {
    this.volumes = { ...v };
    if (!this.rig) return;
    const { ctx, master, sfx, music } = this.rig;
    master.gain.setTargetAtTime(v.muted ? 0 : v.master, ctx.currentTime, 0.02);
    sfx.gain.setTargetAtTime(v.sfx, ctx.currentTime, 0.02);
    music.gain.setTargetAtTime(v.music, ctx.currentTime, 0.02);
  }

  /** Browsers keep a page silent until the player touches it. */
  attachAutoResume(): void {
    if (this.autoResumeAttached || typeof window === 'undefined') return;
    this.autoResumeAttached = true;
    const wake = () => {
      const rig = this.open();
      if (rig && rig.ctx.state !== 'running') rig.ctx.resume().catch(() => {});
    };
    for (const kind of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(kind, wake);
  }

  playSfx(id: SfxId): void {
    const rig = this.open();
    if (!rig) return;
    const { ctx } = rig;
    if (ctx.state !== 'running') {
      // Dropped, not queued: sounds held for a sleeping context all go off at once when it wakes.
      ctx.resume().catch(() => {});
      return;
    }
    const takes = this.effects.get(id);
    if (!takes) {
      const asked = Date.now();
      this.stock(id, 'now', () => {
        if (Date.now() - asked < LATE_MS) this.playSfx(id);
      });
      return;
    }
    const now = ctx.currentTime;
    const last = this.lastHeard.get(id);
    if (this.sounding >= MAX_EFFECTS || (last && now - last.at < REPEAT_S)) return;
    const take = ((last?.take ?? -1) + 1) % takes.length;
    this.lastHeard.set(id, { at: now, take });

    const src = ctx.createBufferSource();
    src.buffer = takes[take];
    const level = ctx.createGain();
    if (takes.length > 1) {
      src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.06;
      level.gain.value = 0.89 + Math.random() * 0.22;
    }
    src.connect(level).connect(rig.sfx);
    src.onended = () => {
      this.sounding--;
      src.disconnect();
      level.disconnect();
    };
    this.sounding++;
    src.start(now);

    const back = STINGS[id];
    if (back) {
      rig.duck.gain.cancelScheduledValues(now);
      rig.duck.gain.setTargetAtTime(0.22, now, 0.07);
      rig.duck.gain.setTargetAtTime(1, now + back, 0.5);
    }
  }

  private stock(id: SfxId, need: 'now' | 'stock', then?: () => void): void {
    this.bank.ask(['fx', id], need, (made) => {
      this.effects.set(id, made.map((z) => this.load(z)));
      then?.();
    });
  }

  private load(z: Zone): AudioBuffer {
    const buffer = this.rig!.ctx.createBuffer(z.channels.length, z.channels[0].length, z.sampleRate);
    z.channels.forEach((c, i) => buffer.copyToChannel(c as Float32Array<ArrayBuffer>, i));
    return buffer;
  }

  /** Play a track on a loop. The one already playing goes on untouched; any other fades out underneath. */
  playMusic(id: MusicId): void {
    if (!this.open()) return;
    const returning = this.leaving !== undefined;
    clearTimeout(this.leaving);
    this.leaving = undefined;
    if (this.wanted === id) {
      if (returning) this.setMusicIntensity(0);
      return;
    }
    this.leave();
    this.wanted = id;
    this.intensity = 0;
    this.prepare(id, ++this.turn);
  }

  stopMusic(): void {
    if (!this.wanted || this.leaving !== undefined) return;
    this.leaving = setTimeout(() => {
      this.leaving = undefined;
      this.turn++;
      this.leave();
    }, HANDOVER_MS);
  }

  /** How many extra layers of the arrangement play. Only boss themes have any. */
  setMusicIntensity(level: number): void {
    this.intensity = Math.min(2, level);
    if (this.playing) this.playing.player.layers = this.intensity;
  }

  bumpMusicIntensity(): void {
    this.setMusicIntensity(this.intensity + 1);
  }

  currentMusic(): MusicId | null {
    return this.leaving === undefined ? this.wanted : null;
  }

  private prepare(id: MusicId, turn: number): void {
    const { ctx } = this.rig!;
    const track = this.tracks.get(id);
    if (!track) {
      this.bank.ask(['score', id], 'music', (made) => {
        this.tracks.set(id, made);
        if (turn === this.turn) this.prepare(id, turn);
      });
      return;
    }
    const room = this.rooms.get(track.space);
    if (!room) {
      this.bank.ask(['room', track.space, ctx.sampleRate], 'music', ([z]) => {
        this.rooms.set(track.space, this.load(z));
        if (turn === this.turn) this.prepare(id, turn);
      });
      return;
    }

    const left = this.places.get(id);
    const from = left === undefined ? track.cues[0] : (track.cues.find((c) => c > left) ?? track.cues[0]);
    const firstUse = new Map<ZoneKey, number>();
    for (const v of track.voices) {
      const at = v.layer * track.length + ((v.t - from + track.length + 0.05) % track.length);
      if (at < (firstUse.get(v.zone) ?? Infinity)) firstUse.set(v.zone, at);
    }
    const order = [...firstUse].sort((a, b) => a[1] - b[1]);
    let awaited = 0;
    const arrived = () => {
      if (--awaited === 0 && turn === this.turn) this.begin(id, track, room, from);
    };
    awaited++;
    for (const [key, at] of order) {
      const known = this.samples.get(key);
      if (known) {
        this.samples.delete(key);
        this.samples.set(key, known);
        continue;
      }
      const soon = at < HEADSTART_S;
      if (soon) awaited++;
      this.bank.ask(['zone', key], 'music', ([z]) => {
        this.samples.set(key, { buffer: this.load(z), loop: z.loop });
        if (soon) arrived();
      });
    }
    arrived();
  }

  private begin(id: MusicId, track: Track, room: AudioBuffer, from: number): void {
    const { ctx, duck } = this.rig!;
    const fade = ctx.createGain();
    fade.connect(duck);
    // Every way in is the start of a section, so the first note needs no fade: only a beat for the last track to fall.
    const player = new TrackPlayer(ctx, fade, track, this.samples, room, ctx.currentTime + 0.3, from);
    player.layers = this.intensity;
    this.playing = { id, track, player, fade };
    this.tick();
    this.ticker = setInterval(() => this.tick(), TICK_MS);
    this.tidy(track);
  }

  private tick(): void {
    if (!this.playing || !this.rig || this.volumes.muted || !this.volumes.music) return;
    this.playing.player.fill(this.rig.ctx.currentTime + AHEAD_S);
  }

  private leave(): void {
    this.wanted = null;
    this.intensity = 0;
    this.bank.drop('music');
    clearInterval(this.ticker);
    const old = this.playing;
    if (!old || !this.rig) return;
    this.playing = null;
    this.places.set(old.id, old.player.position());
    const now = this.rig.ctx.currentTime;
    old.fade.gain.setValueAtTime(1, now);
    old.fade.gain.linearRampToValueAtTime(0.3, now + FADE_S * 0.45);
    old.fade.gain.linearRampToValueAtTime(0, now + FADE_S);
    setTimeout(() => {
      old.player.stop();
      old.fade.disconnect();
    }, FADE_S * 1000 + 200);
  }

  /** Let go of the samples that were heard longest ago, never of those in use. */
  private tidy(track: Track): void {
    const inUse = new Set(track.voices.map((v) => v.zone));
    const size = ({ buffer }: Sample) => buffer.length * buffer.numberOfChannels * 4;
    let total = 0;
    for (const s of this.samples.values()) total += size(s);
    for (const [key, s] of this.samples) {
      if (total <= SAMPLE_BYTES) return;
      if (inUse.has(key)) continue;
      this.samples.delete(key);
      total -= size(s);
    }
  }
}

export const audioEngine = new AudioEngine(new Bank());
