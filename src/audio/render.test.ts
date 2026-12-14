import { describe, expect, it } from 'vitest';
import { edit } from '@/music/edit';
import { newSong } from '@/music/kit';
import { FakeAudioContext } from '@/test/fakeAudio';
import { exportOrder, renderLength, renderWav } from './render';

describe('export', () => {
  it('covers the chain once, or the pattern a few times', () => {
    let song = edit(newSong(), { type: 'select', pattern: 2 });
    expect(exportOrder(song, 3)).toEqual([2, 2, 2]);
    song = edit(edit(song, { type: 'chain', chain: [0, 1, 1] }), { type: 'mode', mode: 'chain' });
    expect(exportOrder(song, 3)).toEqual([0, 1, 1]);
  });

  it('lasts the bars plus a tail for the last sounds to ring out', () => {
    const song = edit(newSong(), { type: 'bpm', bpm: 120 });
    // a bar of sixteenths at 120 is two seconds
    expect(renderLength(song, 4)).toBeCloseTo(9.2);
  });

  it('schedules every hit of every bar offline and reports a silent render', async () => {
    let song = edit(newSong(), { type: 'bpm', bpm: 120 });
    song = edit(song, { type: 'fill', track: 'tom', every: 4 });
    const fake = new FakeAudioContext();
    const offline = Object.assign(fake, {
      startRendering: async () => ({
        numberOfChannels: 2,
        sampleRate: 8000,
        getChannelData: () => new Float32Array(16),
      }),
    });
    const result = await renderWav(song, 2, () => offline as unknown as OfflineAudioContext);
    const toms = [...new Set(fake.started.map((s) => s.time))];
    expect(toms).toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]);
    expect(result.silent).toBe(true);
    expect(result.blob.type).toBe('audio/wav');
  });
});
