import { PATTERNS, STEPS, type Lane, type Pattern, type Song, type Track, type VoiceKind } from './types';

const TRACKS: [string, VoiceKind, string][] = [
  ['kick', 'kick', '#ff8a3d'],
  ['snare', 'snare', '#ffd23f'],
  ['clap', 'clap', '#f25f8b'],
  ['hat', 'hatClosed', '#41d1a8'],
  ['open', 'hatOpen', '#3fb5ff'],
  ['tom', 'tom', '#a98bff'],
  ['rim', 'rim', '#ff6b5b'],
  ['bass', 'bass', '#9be15d'],
];

export const TRACK_NAMES: Record<VoiceKind, string> = {
  kick: 'Бочка',
  snare: 'Малый',
  clap: 'Хлопок',
  hatClosed: 'Хэт',
  hatOpen: 'Открытый',
  tom: 'Том',
  rim: 'Римшот',
  bass: 'Бас',
};

export function defaultTracks(): Track[] {
  return TRACKS.map(([id, voice, color]) => ({
    id,
    name: TRACK_NAMES[voice],
    voice,
    color,
    volume: voice === 'hatClosed' || voice === 'hatOpen' ? 0.6 : 0.8,
    pan: 0,
    tune: 0,
    decay: 1,
    mute: false,
    solo: false,
  }));
}

export const emptyLane = (): Lane => ({ vel: Array(STEPS).fill(0), note: Array(STEPS).fill(0) });

export function emptyPattern(tracks: Track[]): Pattern {
  return { lanes: Object.fromEntries(tracks.map((t) => [t.id, emptyLane()])) };
}

export function newSong(name = 'Новый бит'): Song {
  const tracks = defaultTracks();
  return {
    version: 1,
    name,
    bpm: 112,
    swing: 0,
    master: 0.8,
    tracks,
    patterns: Array.from({ length: PATTERNS }, () => emptyPattern(tracks)),
    current: 0,
    chain: [0],
    mode: 'pattern',
  };
}
