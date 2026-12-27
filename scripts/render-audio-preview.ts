/**
 * Render the whole score and every sound effect to WAV files, and measure them.
 * Music: the full piece plus the first seconds of its repeat, so the loop can
 * be heard. Boss themes come twice: as the fight opens, and with every layer
 * in. Effects: all their takes in a row.
 *
 * Fails when a peak goes over -3 dBFS, or when the loudest and the quietest
 * track are more than 2 dB apart.
 *
 *   npx tsx scripts/render-audio-preview.ts [folder] [--only hub_theme,crit_hit]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { OfflineAudioContext } from 'node-web-audio-api';
import { MUSIC_IDS, SFX_IDS, type MusicId } from '../src/engine/audio/ids';
import { TrackPlayer, type Sample } from '../src/engine/audio/player';
import { SCORES } from '../src/engine/audio/score';
import { renderZone, type Zone, type ZoneKey } from '../src/engine/audio/synth/instruments';
import { renderImpulse } from '../src/engine/audio/synth/reverb';
import { EFFECTS, renderEffect } from '../src/engine/audio/synth/sfx';

const RATE = 44100;
const PEAK_LIMIT = -3;
const SPREAD_LIMIT = 2;
const REPEAT_S = 8;
const FADE_S = 2.5;
const GAP_S = 0.35;

const args = process.argv.slice(2);
const onlyAt = args.indexOf('--only');
const only = onlyAt < 0 ? null : new Set(args[onlyAt + 1].split(','));
const folder = args[0] && onlyAt !== 0 ? args[0] : join(tmpdir(), 'godwake-audio');
const wanted = (id: string) => !only || only.has(id);

function writeWav(name: string, channels: Float32Array[], rate: number): void {
  const frames = channels[0].length;
  const out = Buffer.alloc(44 + frames * 4);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + frames * 4, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(2, 22);
  out.writeUInt32LE(rate, 24);
  out.writeUInt32LE(rate * 4, 28);
  out.writeUInt16LE(4, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(frames * 4, 40);
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < 2; c++) out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, channels[c][i])) * 32767), 44 + i * 4 + c * 2);
  }
  writeFileSync(join(folder, `${name}.wav`), out);
}

const dB = (x: number) => 20 * Math.log10(Math.max(1e-6, x));

function peakDb(channels: Float32Array[]): number {
  let top = 0;
  for (const ch of channels) for (const v of ch) top = Math.max(top, Math.abs(v));
  return dB(top);
}

/** Integrated loudness after ITU-R BS.1770: K-weighted, in gated 400 ms blocks. */
function lufs(channels: Float32Array[], rate: number): number {
  const stage = (f: number, q: number, make: (k: number, a0: number) => [number, number, number]) => {
    const k = Math.tan((Math.PI * f) / rate);
    const a0 = 1 + k / q + k * k;
    return { b: make(k, a0), a1: (2 * (k * k - 1)) / a0, a2: (1 - k / q + k * k) / a0 };
  };
  const vh = 10 ** (3.999843853973347 / 20);
  const vb = vh ** 0.4996667741545416;
  const q1 = 0.7071752369554196;
  const stages = [
    stage(1681.974450955533, q1, (k, a0) => [(vh + (vb * k) / q1 + k * k) / a0, (2 * (k * k - vh)) / a0, (vh - (vb * k) / q1 + k * k) / a0]),
    stage(38.13547087602444, 0.5003270373238773, () => [1, -2, 1]),
  ];
  const hop = Math.floor(rate / 10);
  const tenths = new Float64Array(Math.floor(channels[0].length / hop));
  for (const ch of channels) {
    const z = stages.map(() => [0, 0]);
    for (let i = 0; i < tenths.length * hop; i++) {
      let x = ch[i];
      stages.forEach(({ b, a1, a2 }, s) => {
        const y = b[0] * x + z[s][0];
        z[s][0] = b[1] * x - a1 * y + z[s][1];
        z[s][1] = b[2] * x - a2 * y;
        x = y;
      });
      tenths[Math.floor(i / hop)] += x * x;
    }
  }
  const blocks = Array.from({ length: Math.max(0, tenths.length - 3) }, (_, i) => (tenths[i] + tenths[i + 1] + tenths[i + 2] + tenths[i + 3]) / (hop * 4));
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  const loud = blocks.filter((p) => p > 10 ** ((-70 + 0.691) / 10));
  const gate = mean(loud) * 0.1;
  return -0.691 + 10 * Math.log10(mean(loud.filter((p) => p > gate)));
}

const zones = new Map<ZoneKey, Zone>();

async function renderTrack(id: MusicId, layers: number): Promise<Float32Array[]> {
  const track = SCORES[id]();
  const seconds = track.length + REPEAT_S;
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
  const load = (z: Zone) => {
    const buffer = ctx.createBuffer(z.channels.length, z.channels[0].length, z.sampleRate);
    z.channels.forEach((c, i) => buffer.copyToChannel(c as Float32Array<ArrayBuffer>, i));
    return buffer as unknown as AudioBuffer;
  };
  const samples = new Map<ZoneKey, Sample>();
  for (const { zone } of track.voices) {
    if (samples.has(zone)) continue;
    const z = zones.get(zone) ?? renderZone(zone);
    zones.set(zone, z);
    samples.set(zone, { buffer: load(z), loop: z.loop });
  }
  const room = load({ channels: renderImpulse(track.space, RATE), sampleRate: RATE });
  const web = ctx as unknown as BaseAudioContext;
  const player = new TrackPlayer(web, web.destination, track, samples, room, 0.05, 0);
  player.layers = layers;
  player.fill(1.6);
  for (let t = 0.5; t < seconds - 0.1; t += 0.5) {
    void ctx.suspend(t).then(() => {
      player.fill(Math.min(seconds, t + 1.6));
      return ctx.resume();
    });
  }
  const done = await ctx.startRendering();
  const channels = [done.getChannelData(0), done.getChannelData(1)];
  const fade = Math.floor(FADE_S * RATE);
  for (const ch of channels) for (let i = 0; i < fade; i++) ch[ch.length - 1 - i] *= i / fade;
  return channels;
}

mkdirSync(folder, { recursive: true });
let failed = false;
const loudness: number[] = [];

console.log(`${'music'.padEnd(26)}   length     LUFS     peak   speed`);
for (const id of MUSIC_IDS) {
  if (!wanted(id)) continue;
  const layered = SCORES[id]().voices.some((v) => v.layer > 0);
  for (const layers of layered ? [0, 2] : [0]) {
    const name = `music_${id}${layers ? '_all_layers' : ''}`;
    const from = performance.now();
    const channels = await renderTrack(id, layers);
    const seconds = channels[0].length / RATE;
    const speed = (seconds * 1000) / (performance.now() - from);
    writeWav(name, channels, RATE);
    const level = lufs(channels, RATE);
    const top = peakDb(channels);
    loudness.push(level);
    if (top > PEAK_LIMIT) failed = true;
    console.log(`${name.padEnd(26)}  ${seconds.toFixed(0).padStart(5)} s  ${level.toFixed(1).padStart(7)}  ${top.toFixed(1).padStart(7)}  ${speed.toFixed(0).padStart(4)}x${top > PEAK_LIMIT ? '  TOO HOT' : ''}`);
  }
}

console.log(`\n${'effect'.padEnd(26)}  takes     peak`);
for (const id of SFX_IDS) {
  if (!wanted(id)) continue;
  const takes = Array.from({ length: EFFECTS[id].takes }, (_, take) => renderEffect(id, take));
  const rate = takes[0].sampleRate;
  const step = takes[0].channels[0].length + Math.floor(GAP_S * rate);
  const row = [0, 1].map((c) => {
    const ch = new Float32Array(step * takes.length);
    takes.forEach((z, i) => ch.set(z.channels[c], i * step));
    return ch;
  });
  writeWav(`sfx_${id}`, row, rate);
  const top = peakDb(row);
  if (top > PEAK_LIMIT) failed = true;
  console.log(`${`sfx_${id}`.padEnd(26)}  ${String(takes.length).padStart(5)}  ${top.toFixed(1).padStart(7)}${top > PEAK_LIMIT ? '  TOO HOT' : ''}`);
}

const spread = loudness.length ? Math.max(...loudness) - Math.min(...loudness) : 0;
if (spread > SPREAD_LIMIT) failed = true;
console.log(`\n${folder}\ntracks are ${spread.toFixed(1)} dB apart (limit ${SPREAD_LIMIT}); ${failed ? 'FAILED' : 'all within limits'}`);
process.exit(failed ? 1 : 0);
