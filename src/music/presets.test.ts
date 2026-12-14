import { describe, expect, it } from 'vitest';
import { PRESETS } from './presets';
import { STEPS } from './types';

describe('presets', () => {
  it('build complete sixteen-step beats', () => {
    for (const preset of PRESETS) {
      const song = preset.build();
      for (const pattern of song.patterns)
        for (const lane of Object.values(pattern.lanes)) {
          expect(lane.vel, preset.id).toHaveLength(STEPS);
          expect(lane.note, preset.id).toHaveLength(STEPS);
        }
      expect(song.patterns[0].lanes.kick.vel.some(Boolean), preset.id).toBe(true);
    }
  });

  it('reads accents and bass notes from the rows', () => {
    const house = PRESETS.find((p) => p.id === 'house')!.build();
    expect(house.patterns[0].lanes.kick.vel.slice(0, 8)).toEqual([2, 0, 0, 0, 1, 0, 0, 0]);
    expect(house.patterns[0].lanes.bass.note[5]).toBe(12);
    expect(house.chain).toEqual([0, 0, 1, 1]);
    expect(house.mode).toBe('chain');
  });
});
