import { describe, expect, it } from 'vitest';
import { newSong } from '@/music/kit';
import { FakeAudioContext } from '@/test/fakeAudio';
import { Graph } from './graph';
import { playTrack, scheduleStep } from './schedule';
import { VOICES } from './voices';

describe('voices', () => {
  it('build every voice at any loudness, pitch and length without an illegal ramp', () => {
    const fake = new FakeAudioContext();
    const ctx = fake.asContext();
    for (const voice of Object.values(VOICES))
      for (const gain of [0, 0.72, 1])
        for (const pitch of [-12, 0, 24])
          for (const decay of [0.25, 2]) {
            const s = voice(ctx, ctx.destination, { time: 1, gain, pitch, decay, length: 0.125 });
            expect(s.end).toBeGreaterThan(1);
          }
    expect(fake.started.every((s) => s.time === 1)).toBe(true);
  });
});

describe('scheduleStep', () => {
  it('starts the hits of a step at the step time and nothing for silent steps', () => {
    const fake = new FakeAudioContext();
    let song = newSong();
    song.patterns[0].lanes.kick.vel[0] = 2;
    song.patterns[0].lanes.snare.vel[4] = 1;
    song = { ...song };
    const graph = new Graph(fake.asContext(), song);
    scheduleStep(graph, song, { step: 1, pattern: 0, bar: 0, time: 0.5 });
    expect(fake.started).toHaveLength(0);
    scheduleStep(graph, song, { step: 0, pattern: 0, bar: 0, time: 0.5 });
    expect(fake.started.length).toBeGreaterThan(0);
    expect(new Set(fake.started.map((s) => s.time))).toEqual(new Set([0.5]));
  });

  it('lets a closed hat cut off a ringing open one', () => {
    const fake = new FakeAudioContext();
    const song = newSong();
    const graph = new Graph(fake.asContext(), song);
    playTrack(graph, song, 'open', 1, 1);
    const ringing = graph.openHat!;
    playTrack(graph, song, 'hat', 1.1, 1);
    const events = (ringing.gain.gain as unknown as { events: [string, number, number][] }).events;
    expect(events).toContainEqual(['cancel', 0, 1.1]);
    expect(graph.openHat).toBeNull();
  });
});
