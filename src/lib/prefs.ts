/**
 * Habits of the person rather than of the beat: whether the metronome is on, which track was open.
 * Kept apart from the beat so a shared link never switches someone's metronome on.
 */
const KEY = 'beatgrid.prefs';

export interface Prefs {
  metronome: boolean;
  track: string;
}

const DEFAULTS: Prefs = { metronome: false, track: 'kick' };

export function loadPrefs(): Prefs {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return {
      metronome: typeof saved.metronome === 'boolean' ? saved.metronome : DEFAULTS.metronome,
      track: typeof saved.track === 'string' ? saved.track : DEFAULTS.track,
    };
  } catch {
    return DEFAULTS;
  }
}

export function savePrefs(prefs: Prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // a full or forbidden storage only costs the habit
  }
}
