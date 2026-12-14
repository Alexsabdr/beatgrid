import { describe, expect, it } from 'vitest';
import { randomLane, seeded } from './random';

describe('randomLane', () => {
  it('gives the same groove for the same seed', () => {
    expect(randomLane('kick', seeded(7))).toEqual(randomLane('kick', seeded(7)));
    expect(randomLane('kick', seeded(7))).not.toEqual(randomLane('kick', seeded(8)));
  });

  it('keeps each voice to its habits', () => {
    let snareOnBackbeat = 0;
    let snareElsewhere = 0;
    for (let seed = 0; seed < 200; seed++) {
      const { vel } = randomLane('snare', seeded(seed));
      snareOnBackbeat += (vel[4] ? 1 : 0) + (vel[12] ? 1 : 0);
      snareElsewhere += vel.filter((v, i) => v && i !== 4 && i !== 12).length;
      // a snare never lands on the first beat
      expect(vel[0]).toBe(0);
    }
    expect(snareOnBackbeat).toBeGreaterThan(snareElsewhere * 3);
  });

  it('plays bass notes from the scale only, and busier with more density', () => {
    const notes = new Set<number>();
    let sparse = 0;
    let busy = 0;
    for (let seed = 0; seed < 100; seed++) {
      randomLane('bass', seeded(seed)).note.forEach((n) => notes.add(n));
      sparse += randomLane('hatClosed', seeded(seed), 0).vel.filter(Boolean).length;
      busy += randomLane('hatClosed', seeded(seed), 1).vel.filter(Boolean).length;
    }
    expect([...notes].sort((a, b) => a - b)).toEqual([0, 3, 5, 7, 10, 12]);
    expect(busy).toBeGreaterThan(sparse * 1.5);
  });
});
