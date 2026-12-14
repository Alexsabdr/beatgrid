import { describe, expect, it } from 'vitest';
import { StepClock, stepDuration, swingOffset } from './timing';

const single = () => [0];

describe('timing', () => {
  it('makes a sixteenth a quarter of a beat', () => {
    expect(stepDuration(120)).toBe(0.125);
    expect(stepDuration(60)).toBe(0.25);
  });

  it('delays only the second sixteenth of each pair', () => {
    expect(swingOffset(0, 0.3, 0.1)).toBe(0);
    expect(swingOffset(1, 0.3, 0.1)).toBeCloseTo(0.03);
    expect(swingOffset(2, 0.3, 0.1)).toBe(0);
  });

  it('hands out the steps inside the window, each at its exact time', () => {
    const clock = new StepClock(1, single);
    expect(clock.advance(1.3, 120, 0).map((e) => [e.step, e.time])).toEqual([
      [0, 1],
      [1, 1.125],
      [2, 1.25],
    ]);
    // the next call picks up where the last one stopped
    expect(clock.advance(1.4, 120, 0).map((e) => e.step)).toEqual([3]);
    expect(clock.advance(1.4, 120, 0)).toEqual([]);
  });

  it('wraps after sixteen steps and walks the chain', () => {
    const clock = new StepClock(0, () => [2, 5]);
    const events = clock.advance(stepDuration(120) * 33 - 0.001, 120, 0);
    expect(events).toHaveLength(33);
    expect(events[15]).toMatchObject({ step: 15, pattern: 2 });
    expect(events[16]).toMatchObject({ step: 0, pattern: 5 });
    expect(events[32]).toMatchObject({ step: 0, pattern: 2, bar: 2 });
  });

  it('follows a tempo change from the next step on', () => {
    const clock = new StepClock(0, single);
    clock.advance(0.01, 120, 0);
    const [next] = clock.advance(0.2, 60, 0);
    // the step already booked keeps its length; the next one is laid out at the new tempo
    expect(next.time).toBe(0.125);
  });

  it('plays a swung step late but never out of order', () => {
    const clock = new StepClock(0, single);
    const times = clock.advance(1, 120, 0.5).map((e) => e.time);
    for (let i = 1; i < times.length; i++) expect(times[i]).toBeGreaterThan(times[i - 1]);
    expect(times[1]).toBeCloseTo(0.1875);
  });

  it('switches to another pattern only when the bar is over', () => {
    let order = [0];
    const clock = new StepClock(0, () => order);
    clock.advance(stepDuration(120) * 5 - 0.001, 120, 0);
    order = [3];
    const rest = clock.advance(stepDuration(120) * 17 - 0.001, 120, 0);
    expect(rest.filter((e) => e.pattern === 0).map((e) => e.step)).toEqual([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
    expect(rest[rest.length - 1]).toMatchObject({ step: 0, pattern: 3 });
  });
});
