import { emptyLane, emptyPattern } from './kit';
import {
  BPM_MAX,
  BPM_MIN,
  STEPS,
  SWING_MAX,
  type Lane,
  type Pattern,
  type Song,
  type Track,
  type Velocity,
} from './types';

/** Every change to a beat is one of these: the reducer is the only code that edits a song. */
export type Edit =
  | { type: 'step'; track: string; step: number; vel: Velocity; pattern?: number }
  | { type: 'note'; track: string; step: number; note: number }
  | { type: 'track'; track: string; patch: Partial<Omit<Track, 'id' | 'voice'>> }
  | { type: 'solo'; track: string }
  | { type: 'bpm'; bpm: number }
  | { type: 'swing'; swing: number }
  | { type: 'master'; master: number }
  | { type: 'name'; name: string }
  | { type: 'select'; pattern: number }
  | { type: 'copy'; from: number; to: number }
  | { type: 'paste'; pattern: Pattern }
  | { type: 'clear'; track?: string }
  | { type: 'shift'; track: string; by: number }
  | { type: 'fill'; track: string; every: number; offset?: number }
  | { type: 'chain'; chain: number[] }
  | { type: 'mode'; mode: Song['mode'] }
  | { type: 'lane'; track: string; lane: Lane }
  | { type: 'load'; song: Song };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function withLane(song: Song, track: string, change: (lane: Lane) => Lane, index = song.current): Song {
  const pattern = song.patterns[index];
  if (!pattern) return song;
  const lane = pattern.lanes[track] ?? emptyLane();
  const patterns = song.patterns.slice();
  patterns[index] = { lanes: { ...pattern.lanes, [track]: change(lane) } };
  return { ...song, patterns };
}

/** Returns the same song, not a copy, when nothing changes, so callers can skip saving and undo steps. */
export function edit(song: Song, e: Edit): Song {
  const next = change(song, e);
  if (next === song) return song;
  for (const key of ['bpm', 'swing', 'master', 'name', 'current', 'mode'] as const)
    if (next[key] !== song[key]) return next;
  return next.patterns === song.patterns && next.tracks === song.tracks && next.chain === song.chain ? song : next;
}

function change(song: Song, e: Edit): Song {
  switch (e.type) {
    case 'step': {
      // recording into a song writes into the pattern that is playing, which need not be the open one
      const index = e.pattern ?? song.current;
      if ((song.patterns[index]?.lanes[e.track]?.vel[e.step] ?? 0) === e.vel) return song;
      return withLane(song, e.track, (l) => ({ ...l, vel: l.vel.map((v, i) => (i === e.step ? e.vel : v)) }), index);
    }
    case 'note':
      return withLane(song, e.track, (l) => ({
        ...l,
        note: l.note.map((n, i) => (i === e.step ? clamp(Math.round(e.note), -12, 24) : n)),
      }));
    case 'lane':
      return withLane(song, e.track, () => e.lane);
    case 'track': {
      const patch = { ...e.patch };
      if (patch.volume !== undefined) patch.volume = clamp(patch.volume, 0, 1);
      if (patch.pan !== undefined) patch.pan = clamp(patch.pan, -1, 1);
      if (patch.tune !== undefined) patch.tune = clamp(Math.round(patch.tune), -12, 12);
      if (patch.decay !== undefined) patch.decay = clamp(patch.decay, 0.25, 2);
      return { ...song, tracks: song.tracks.map((t) => (t.id === e.track ? { ...t, ...patch } : t)) };
    }
    case 'solo': {
      // solo is exclusive by default: soloing another track moves it there, soloing it again clears it
      const on = !song.tracks.find((t) => t.id === e.track)?.solo;
      return { ...song, tracks: song.tracks.map((t) => ({ ...t, solo: t.id === e.track ? on : false })) };
    }
    case 'bpm':
      return { ...song, bpm: clamp(Math.round(e.bpm), BPM_MIN, BPM_MAX) };
    case 'swing':
      return { ...song, swing: clamp(e.swing, 0, SWING_MAX) };
    case 'master':
      return { ...song, master: clamp(e.master, 0, 1) };
    case 'name':
      return { ...song, name: e.name.trim().slice(0, 60) || song.name };
    case 'select':
      return { ...song, current: clamp(e.pattern, 0, song.patterns.length - 1) };
    case 'copy': {
      if (e.from === e.to) return song;
      const patterns = song.patterns.slice();
      patterns[e.to] = structuredClone(song.patterns[e.from]);
      return { ...song, patterns, current: e.to };
    }
    case 'paste': {
      // only lanes of tracks this song has; the rest of the clipboard is ignored
      const patterns = song.patterns.slice();
      const lanes = { ...song.patterns[song.current].lanes };
      for (const id of Object.keys(lanes)) if (e.pattern.lanes[id]) lanes[id] = structuredClone(e.pattern.lanes[id]);
      patterns[song.current] = { lanes };
      return { ...song, patterns };
    }
    case 'clear': {
      if (e.track) return withLane(song, e.track, () => emptyLane());
      const patterns = song.patterns.slice();
      patterns[song.current] = emptyPattern(song.tracks);
      return { ...song, patterns };
    }
    case 'shift':
      // rotate: what falls off one end comes back on the other, so a groove can be nudged and back
      return withLane(song, e.track, (l) => ({ vel: rotate(l.vel, e.by), note: rotate(l.note, e.by) }));
    case 'fill':
      return withLane(song, e.track, (l) => ({
        ...l,
        vel: l.vel.map((v, i) => ((i - (e.offset ?? 0)) % e.every === 0 && i >= (e.offset ?? 0) ? 1 : v)),
      }));
    case 'chain':
      return { ...song, chain: e.chain.filter((p) => p >= 0 && p < song.patterns.length).slice(0, 32) };
    case 'mode':
      return { ...song, mode: e.mode };
    case 'load':
      return e.song;
  }
}

function rotate<T>(items: T[], by: number): T[] {
  const n = ((by % STEPS) + STEPS) % STEPS;
  return [...items.slice(STEPS - n), ...items.slice(0, STEPS - n)];
}

/** Whether a track is heard: muted ones never; if anything is soloed, only soloed ones. */
export function audible(song: Song, track: Track): boolean {
  if (track.mute) return false;
  return song.tracks.some((t) => t.solo) ? track.solo : true;
}

/** Patterns with at least one hit, for the pattern bank's dots. */
export const isEmpty = (song: Song, index: number) =>
  Object.values(song.patterns[index].lanes).every((l) => l.vel.every((v) => v === 0));
