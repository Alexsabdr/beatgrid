import { edit, type Edit } from './edit';
import type { Song } from './types';

/**
 * Undo for a beat. Songs are immutable values, so a step back is just the previous value: no inverse
 * operations to get wrong. Turning a knob sends dozens of edits; those that share a `group` and follow one
 * another become one step, so Undo takes the whole turn back.
 */
export interface History {
  past: Song[];
  present: Song;
  future: Song[];
  group: string | null;
}

export const LIMIT = 200;

export const start = (song: Song): History => ({ past: [], present: song, future: [], group: null });

/** Edits that change what you look at, not what you hear, are not worth an undo step of their own. */
const QUIET = new Set<Edit['type']>(['select']);

export function apply(h: History, e: Edit, group: string | null = null): History {
  const next = edit(h.present, e);
  if (next === h.present) return h;
  if (QUIET.has(e.type)) return { ...h, present: next };
  if (group && group === h.group) return { ...h, present: next, future: [] };
  return { past: [...h.past, h.present].slice(-LIMIT), present: next, future: [], group };
}

export function undo(h: History): History {
  if (!h.past.length) return h;
  // keep looking at the pattern you are in: undo brings back sound, not a jump to another pattern
  const previous = { ...h.past[h.past.length - 1], current: h.present.current };
  return { past: h.past.slice(0, -1), present: previous, future: [h.present, ...h.future], group: null };
}

export function redo(h: History): History {
  if (!h.future.length) return h;
  const next = { ...h.future[0], current: h.present.current };
  return { past: [...h.past, h.present], present: next, future: h.future.slice(1), group: null };
}

/** Ends a knob turn: the next edit starts a new step even in the same group. */
export const seal = (h: History): History => (h.group ? { ...h, group: null } : h);
