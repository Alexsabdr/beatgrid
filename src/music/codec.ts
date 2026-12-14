import { edit } from './edit';
import { newSong } from './kit';
import { PATTERNS, STEPS, type Song, type Velocity } from './types';

/**
 * A beat packed small enough for a link. A lane's sixteen steps take two bits each, so a whole row fits in
 * eight hex digits; notes are written only where a lane has any. Values are scaled to integers.
 */
interface Packed {
  v: 1;
  n: string;
  b: number;
  s: number;
  m: number;
  /** id, volume, pan, tune, decay, mute */
  t: [string, number, number, number, number, 0 | 1][];
  /** pattern index → track id → "hex" or "hex:notes" */
  p: Record<string, Record<string, string>>;
  c: number[];
  o: 0 | 1;
}

export class SongFormatError extends Error {}

export function packLane(vel: Velocity[], note: number[]): string {
  let bits = 0n;
  vel.forEach((v, i) => (bits |= BigInt(v) << BigInt(i * 2)));
  const hex = bits.toString(16).padStart(8, '0');
  return note.some((n) => n !== 0) ? `${hex}:${note.join(',')}` : hex;
}

export function unpackLane(text: string): { vel: Velocity[]; note: number[] } {
  const [hex, notes] = text.split(':');
  if (!/^[0-9a-f]{1,8}$/.test(hex)) throw new SongFormatError('bad lane');
  const bits = BigInt('0x' + hex);
  const vel = Array.from({ length: STEPS }, (_, i) => Math.min(2, Number((bits >> BigInt(i * 2)) & 3n)) as Velocity);
  const parsed = notes ? notes.split(',').map(Number) : [];
  return { vel, note: vel.map((_, i) => (Number.isFinite(parsed[i]) ? parsed[i] : 0)) };
}

export function pack(song: Song): Packed {
  const p: Packed['p'] = {};
  song.patterns.forEach((pattern, i) => {
    const lanes: Record<string, string> = {};
    for (const [id, lane] of Object.entries(pattern.lanes))
      if (lane.vel.some(Boolean)) lanes[id] = packLane(lane.vel, lane.note);
    if (Object.keys(lanes).length) p[i] = lanes;
  });
  return {
    v: 1,
    n: song.name,
    b: song.bpm,
    s: Math.round(song.swing * 100),
    m: Math.round(song.master * 100),
    t: song.tracks.map((t) => [
      t.id,
      Math.round(t.volume * 100),
      Math.round(t.pan * 100),
      t.tune,
      Math.round(t.decay * 100),
      t.mute ? 1 : 0,
    ]),
    p,
    c: song.chain,
    o: song.mode === 'chain' ? 1 : 0,
  };
}

/** Rebuilds a song through the same edits the screen uses, so every value from outside is clamped the same way. */
export function unpack(data: unknown): Song {
  const d = data as Partial<Packed> | null;
  if (!d || typeof d !== 'object' || d.v !== 1) throw new SongFormatError('not a beat');
  let song = newSong(typeof d.n === 'string' ? d.n : undefined);
  const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
  song = edit(song, { type: 'bpm', bpm: num(d.b, song.bpm) });
  song = edit(song, { type: 'swing', swing: num(d.s, 0) / 100 });
  song = edit(song, { type: 'master', master: num(d.m, 80) / 100 });
  for (const row of Array.isArray(d.t) ? d.t : []) {
    if (!Array.isArray(row)) continue;
    const [id, volume, pan, tune, decay, mute] = row;
    song = edit(song, {
      type: 'track',
      track: String(id),
      patch: {
        volume: num(volume, 80) / 100,
        pan: num(pan, 0) / 100,
        tune: num(tune, 0),
        decay: num(decay, 100) / 100,
        mute: mute === 1,
      },
    });
  }
  const known = new Set(song.tracks.map((t) => t.id));
  for (const [index, lanes] of Object.entries(d.p ?? {})) {
    const pattern = Number(index);
    if (!(pattern >= 0 && pattern < PATTERNS) || !lanes || typeof lanes !== 'object') continue;
    song = edit(song, { type: 'select', pattern });
    for (const [track, text] of Object.entries(lanes))
      if (known.has(track) && typeof text === 'string')
        song = edit(song, { type: 'lane', track, lane: unpackLane(text) });
  }
  song = edit(song, { type: 'select', pattern: 0 });
  song = edit(song, { type: 'chain', chain: Array.isArray(d.c) && d.c.length ? d.c.map((c) => num(c, 0)) : [0] });
  return edit(song, { type: 'mode', mode: d.o === 1 ? 'chain' : 'pattern' });
}

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const fromBase64Url = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** For a link: `#b=<code>`. */
export const encodeSong = (song: Song) => toBase64Url(new TextEncoder().encode(JSON.stringify(pack(song))));

export function decodeSong(code: string): Song {
  try {
    return unpack(JSON.parse(new TextDecoder().decode(fromBase64Url(code))));
  } catch (e) {
    throw e instanceof SongFormatError ? e : new SongFormatError('broken link');
  }
}
