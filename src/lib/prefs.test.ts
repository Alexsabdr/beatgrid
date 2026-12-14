import { beforeEach, describe, expect, it } from 'vitest';
import { loadPrefs, savePrefs } from './prefs';

beforeEach(() => localStorage.clear());

describe('prefs', () => {
  it('defaults, remembers and shrugs off junk', () => {
    expect(loadPrefs()).toEqual({ metronome: false, track: 'kick' });
    savePrefs({ metronome: true, track: 'bass' });
    expect(loadPrefs()).toEqual({ metronome: true, track: 'bass' });
    localStorage.setItem('beatgrid.prefs', '{"metronome":"да"}');
    expect(loadPrefs().metronome).toBe(false);
    localStorage.setItem('beatgrid.prefs', '{');
    expect(loadPrefs().track).toBe('kick');
  });
});
