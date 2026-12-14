import { describe, expect, it } from 'vitest';
import { decodeSong, encodeSong, packLane, SongFormatError, unpackLane } from './codec';
import { edit } from './edit';
import { newSong } from './kit';
import { PRESETS } from './presets';

describe('codec', () => {
  it('packs a lane into eight hex digits, notes only when there are any', () => {
    const vel = [2, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1] as const;
    const packed = packLane([...vel], Array(16).fill(0));
    expect(packed).toMatch(/^[0-9a-f]{8}$/);
    expect(unpackLane(packed).vel).toEqual(vel);
    const note = Array.from({ length: 16 }, (_, i) => (i === 3 ? -5 : 0));
    expect(unpackLane(packLane([...vel], note)).note[3]).toBe(-5);
  });

  it('brings every preset back exactly from its link', () => {
    for (const preset of PRESETS) {
      const song = preset.build();
      const back = decodeSong(encodeSong(song));
      expect(back.patterns, preset.id).toEqual(song.patterns);
      expect({ ...back, patterns: [] }).toEqual({ ...song, patterns: [], current: 0 });
    }
  });

  it('keeps track settings, and the link stays short', () => {
    let song = edit(newSong('Ночной'), {
      type: 'track',
      track: 'snare',
      patch: { volume: 0.35, pan: -0.5, tune: 3, mute: true },
    });
    song = edit(song, { type: 'swing', swing: 0.27 });
    const code = encodeSong(PRESETS[0].build());
    expect(code.length).toBeLessThan(700);
    const back = decodeSong(encodeSong(song));
    expect(back.tracks.find((t) => t.id === 'snare')).toMatchObject({ volume: 0.35, pan: -0.5, tune: 3, mute: true });
    expect(back.swing).toBe(0.27);
    expect(back.name).toBe('Ночной');
  });

  it('refuses garbage and clamps nonsense from a hand-made link', () => {
    expect(() => decodeSong('не-ссылка')).toThrow(SongFormatError);
    expect(() => decodeSong(btoa('{"v":2}'))).toThrow(SongFormatError);
    const sneaky = btoa(
      JSON.stringify({ v: 1, b: 9000, t: [['kick', 900, 0, 99, 100, 0]], p: { 77: { kick: 'ff' } } }),
    );
    const song = decodeSong(sneaky);
    expect(song.bpm).toBe(200);
    expect(song.tracks[0]).toMatchObject({ volume: 1, tune: 12 });
  });

  it('carries the song chain and mode, but not a solo you were just listening to', () => {
    let song = edit(newSong(), { type: 'chain', chain: [0, 2, 2, 7] });
    song = edit(song, { type: 'mode', mode: 'chain' });
    song = edit(song, { type: 'solo', track: 'bass' });
    const back = decodeSong(encodeSong(song));
    expect(back.chain).toEqual([0, 2, 2, 7]);
    expect(back.mode).toBe('chain');
    expect(back.tracks.some((t) => t.solo)).toBe(false);
  });

  it('ignores lanes of tracks this machine does not have', () => {
    const odd = btoa(JSON.stringify({ v: 1, p: { 0: { cowbell: 'ffffffff', kick: '00000003' } } }));
    const song = decodeSong(odd);
    expect(song.patterns[0].lanes.cowbell).toBeUndefined();
    expect(song.patterns[0].lanes.kick.vel[0]).toBe(2);
  });
});
