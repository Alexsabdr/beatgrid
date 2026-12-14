import { describe, expect, it } from 'vitest';
import { apply, LIMIT, redo, seal, start, undo } from './history';
import { newSong } from './kit';

const kickAt = (h: ReturnType<typeof start>, step: number) => h.present.patterns[0].lanes.kick.vel[step];

describe('history', () => {
  it('undoes and redoes edits one at a time', () => {
    let h = start(newSong());
    h = apply(h, { type: 'step', track: 'kick', step: 0, vel: 1 });
    h = apply(h, { type: 'step', track: 'kick', step: 4, vel: 1 });
    h = undo(h);
    expect([kickAt(h, 0), kickAt(h, 4)]).toEqual([1, 0]);
    h = redo(h);
    expect(kickAt(h, 4)).toBe(1);
    h = undo(undo(h));
    expect(h.past).toHaveLength(0);
    expect(undo(h)).toBe(h);
  });

  it('turns a knob into one step, and the next turn into another', () => {
    let h = start(newSong());
    for (const bpm of [100, 101, 102, 103]) h = apply(h, { type: 'bpm', bpm }, 'bpm');
    h = seal(h);
    for (const bpm of [110, 120]) h = apply(h, { type: 'bpm', bpm }, 'bpm');
    expect(h.past).toHaveLength(2);
    h = undo(h);
    expect(h.present.bpm).toBe(103);
    h = undo(h);
    expect(h.present.bpm).toBe(112);
  });

  it('does not count switching patterns, and stays on the pattern you are in', () => {
    let h = start(newSong());
    h = apply(h, { type: 'step', track: 'kick', step: 0, vel: 1 });
    h = apply(h, { type: 'select', pattern: 3 });
    expect(h.past).toHaveLength(1);
    h = undo(h);
    expect(h.present.current).toBe(3);
    expect(kickAt(h, 0)).toBe(0);
  });

  it('drops redo after a new edit and forgets the oldest steps past the limit', () => {
    let h = start(newSong());
    h = apply(h, { type: 'bpm', bpm: 90 });
    h = undo(h);
    h = apply(h, { type: 'bpm', bpm: 95 });
    expect(h.future).toHaveLength(0);
    for (let i = 0; i < LIMIT + 20; i++) h = apply(h, { type: 'bpm', bpm: 60 + (i % 100) });
    expect(h.past).toHaveLength(LIMIT);
  });

  it('ignores edits that change nothing', () => {
    const h = start(newSong());
    expect(apply(h, { type: 'mode', mode: 'pattern' })).toBe(h);
    expect(apply(h, { type: 'bpm', bpm: h.present.bpm })).toBe(h);
    expect(apply(h, { type: 'step', track: 'kick', step: 3, vel: 0 })).toBe(h);
    expect(apply(h, { type: 'load', song: h.present })).toBe(h);
  });
});
