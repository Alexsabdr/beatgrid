import { PATTERNS, STEPS, type Lane, type Pattern, type Song, type Track, type VoiceKind } from './types';

const TRACKS: [string, VoiceKind, string][] = [
  ['kick', 'kick', '#e2552c'],
  ['snare', 'snare', '#eea722'],
  ['clap', 'clap', '#d8467b'],
  ['hat', 'hatClosed', '#24a483'],
  ['open', 'hatOpen', '#2b86cf'],
  ['tom', 'tom', '#7a5fd3'],
  ['rim', 'rim', '#b7772a'],
  ['bass', 'bass', '#4c9a3a'],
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

/** Voices whose steps carry a note: the bass plays lines, the tom plays fills that climb or fall. */
export const PITCHED = new Set<VoiceKind>(['bass', 'tom']);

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
