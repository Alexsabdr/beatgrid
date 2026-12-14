import { decodeSong, encodeSong } from '@/music/codec';
import type { Song } from '@/music/types';

/**
 * Beats live in localStorage, packed with the link codec: a beat is a few hundred bytes, and one format for
 * links, files and storage means one parser to trust. The open beat is kept apart from the saved ones, so
 * a reload brings back exactly what was on screen.
 */
const WORKING = 'beatgrid.working';
const LIBRARY = 'beatgrid.library';

export interface SavedBeat {
  id: string;
  name: string;
  bpm: number;
  savedAt: number;
  code: string;
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Storage can be full or forbidden (private windows); the beat still plays, it just is not kept. */
function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadWorking(): Song | null {
  const code = read<string | null>(WORKING, null);
  if (!code) return null;
  try {
    return decodeSong(code);
  } catch {
    return null;
  }
}

export const saveWorking = (song: Song) => write(WORKING, encodeSong(song));

export function listBeats(): SavedBeat[] {
  const list = read<SavedBeat[]>(LIBRARY, []);
  return Array.isArray(list)
    ? list.filter((b) => b && typeof b.code === 'string').sort((a, b) => b.savedAt - a.savedAt)
    : [];
}

/** Saving under a name already in the list replaces that beat instead of adding a twin. */
export function saveBeat(song: Song, now = Date.now()): SavedBeat {
  const list = listBeats();
  const existing = list.find((b) => b.name === song.name);
  const beat: SavedBeat = {
    id: existing?.id ?? now.toString(36) + Math.random().toString(36).slice(2, 6),
    name: song.name,
    bpm: song.bpm,
    savedAt: now,
    code: encodeSong(song),
  };
  write(LIBRARY, [beat, ...list.filter((b) => b.id !== beat.id)]);
  return beat;
}

export function deleteBeat(id: string) {
  write(
    LIBRARY,
    listBeats().filter((b) => b.id !== id),
  );
}

export const openBeat = (beat: SavedBeat): Song => decodeSong(beat.code);
