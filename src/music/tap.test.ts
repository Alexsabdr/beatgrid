import { describe, expect, it } from 'vitest';
import { TapTempo } from './tap';

describe('TapTempo', () => {
  it('needs three taps, then follows the gaps', () => {
    const tap = new TapTempo();
    expect(tap.tap(0)).toBeNull();
    expect(tap.tap(500)).toBeNull();
    expect(tap.tap(1000)).toBe(120);
  });

  it('is not thrown by one sloppy tap', () => {
    const tap = new TapTempo();
    let bpm: number | null = null;
    for (const t of [0, 600, 1200, 1500, 2100, 2700]) bpm = tap.tap(t);
    expect(bpm).toBe(100);
  });

  it('starts over after a pause', () => {
    const tap = new TapTempo();
    [0, 500, 1000].forEach((t) => tap.tap(t));
    expect(tap.tap(5000)).toBeNull();
  });
});
