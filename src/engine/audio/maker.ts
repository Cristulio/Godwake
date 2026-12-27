import type { MusicId, SfxId } from './ids';
import { SCORES } from './score';
import type { Track } from './score/song';
import { renderZone, type Zone, type ZoneKey } from './synth/instruments';
import { renderImpulse, type SpaceId } from './synth/reverb';
import { EFFECTS, renderEffect } from './synth/sfx';

/** Something the engine needs computed: a score, a room, one pitch of an instrument, or every take of an effect. */
export type Order = ['score', MusicId] | ['room', SpaceId, number] | ['zone', ZoneKey] | ['fx', SfxId];

export type Made<O extends Order = Order> = O extends ['score', MusicId] ? Track : Zone[];

export function make(order: Order): Track | Zone[] {
  switch (order[0]) {
    case 'score':
      return SCORES[order[1]]();
    case 'room':
      return [{ channels: renderImpulse(order[1], order[2]), sampleRate: order[2] }];
    case 'zone':
      return [renderZone(order[1])];
    case 'fx':
      return Array.from({ length: EFFECTS[order[1]].takes }, (_, take) => renderEffect(order[1], take));
  }
}
