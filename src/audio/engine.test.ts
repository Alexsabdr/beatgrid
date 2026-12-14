import { describe, expect, it } from 'vitest';
import { edit } from '@/music/edit';
import { newSong } from '@/music/kit';
import { FakeAudioContext } from '@/test/fakeAudio';
import { Engine, HIDDEN_LOOKAHEAD, LOOKAHEAD, type Timers } from './engine';

function setup(hidden = false) {
  const fake = new FakeAudioContext();
  let tick: (() => void) | null = null;
  const timers: Timers = {
    setInterval: (fn) => ((tick = fn), 1),
    clearInterval: () => (tick = null),
  };
  let song = edit(newSong(), { type: 'bpm', bpm: 120 });
  song = edit(song, { type: 'fill', track: 'kick', every: 4 });
  const engine = new Engine(
    song,
    () => fake.asContext(),
    timers,
    () => hidden,
  );
  /** Lets audio time pass and the timer fire, like a running page would. */
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += 0.025) {
      fake.advance(0.025);
      tick?.();
    }
  };
  return { fake, engine, run, kicks: () => fake.started.filter((s) => s.kind === 'osc').length };
}

describe('Engine', () => {
  it('makes no sound and no context until asked to', () => {
    const { fake, engine } = setup();
    expect(engine.analyser).toBeNull();
    expect(fake.started).toHaveLength(0);
  });

  it('books hits only a short way ahead of the clock', async () => {
    const { fake, engine, run } = setup();
    await engine.start();
    run(1);
    const latest = Math.max(...fake.started.map((s) => s.time));
    expect(latest).toBeLessThanOrEqual(fake.currentTime + LOOKAHEAD);
    // kicks on every beat at 120: half a second apart
    const times = [...new Set(fake.started.filter((s) => s.kind === 'osc').map((s) => s.time))];
    expect(times[1] - times[0]).toBeCloseTo(0.5);
  });

  it('reports the step being heard, not the one booked', async () => {
    const { engine, run } = setup();
    await engine.start();
    expect(engine.now()).toBeNull();
    run(0.07);
    expect(engine.now()?.step).toBe(0);
    run(0.125);
    expect(engine.now()?.step).toBe(1);
  });

  it('stops booking on stop, and says so', async () => {
    const { fake, engine, run } = setup();
    const heard: boolean[] = [];
    engine.subscribe(() => heard.push(engine.playing));
    await engine.start();
    run(0.5);
    engine.stop();
    const before = fake.started.length;
    run(1);
    expect(fake.started.length).toBe(before);
    expect(engine.now()).toBeNull();
    expect(heard).toEqual([true, false]);
  });

  it('plays a pad at once, even when stopped', async () => {
    const { fake, engine } = setup();
    await engine.audition('snare');
    expect(fake.started.length).toBeGreaterThan(0);
    expect(fake.started[0].time).toBeCloseTo(0.005);
  });

  it('books further ahead in a hidden tab, where timers fire about once a second', async () => {
    const { fake, engine } = setup(true);
    await engine.start();
    const latest = Math.max(...fake.started.map((s) => s.time));
    expect(latest).toBeGreaterThan(LOOKAHEAD);
    expect(latest).toBeLessThanOrEqual(HIDDEN_LOOKAHEAD);
  });

  it('snaps a hand-played hit to the nearer step', async () => {
    const { engine, run } = setup();
    await engine.start();
    // steps at 0.06, 0.185, 0.31…; at 0.1 the first is nearer, at 0.15 the second
    run(0.1);
    expect(engine.nearestStep()?.step).toBe(0);
    run(0.05);
    expect(engine.nearestStep()?.step).toBe(1);
  });

  it('adds a tick on every beat with the metronome on', async () => {
    const oscillators = async (metronome: boolean) => {
      const { fake, engine, run } = setup();
      engine.metronome = metronome;
      await engine.start();
      run(2);
      return fake.started.filter((s) => s.kind === 'osc').length;
    };
    const plain = await oscillators(false);
    // two seconds at 120 are four beats, plus the one booked ahead
    expect((await oscillators(true)) - plain).toBe(5);
  });

  it('counts a bar in before the beat when asked', async () => {
    const { fake, engine, run } = setup();
    await engine.start({ countIn: true });
    const clicks = fake.started.filter((s) => s.time < 2);
    expect(clicks.map((s) => s.time)).toEqual([0.06, 0.56, 1.06, 1.56]);
    run(2.1);
    expect(engine.now()?.step).toBe(0);
    expect(engine.now()?.time).toBeCloseTo(2.06);
  });
});
