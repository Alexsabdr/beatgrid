import { describe, expect, it } from 'vitest';
import { audible, edit, isEmpty } from './edit';
import { newSong } from './kit';

const hits = (lane: { vel: number[] }) => lane.vel.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);

describe('edit', () => {
  it('sets steps in the current pattern only', () => {
    let song = newSong();
    song = edit(song, { type: 'step', track: 'kick', step: 4, vel: 2 });
    expect(song.patterns[0].lanes.kick.vel[4]).toBe(2);
    song = edit(song, { type: 'select', pattern: 1 });
    expect(isEmpty(song, 1)).toBe(true);
    expect(isEmpty(song, 0)).toBe(false);
  });

  it('can write a step into a pattern other than the open one', () => {
    const song = edit(newSong(), { type: 'step', track: 'kick', step: 2, vel: 1, pattern: 5 });
    expect(song.patterns[5].lanes.kick.vel[2]).toBe(1);
    expect(isEmpty(song, 0)).toBe(true);
  });

  it('fills every n-th step and rotates a lane both ways', () => {
    let song = edit(newSong(), { type: 'fill', track: 'hat', every: 2 });
    expect(hits(song.patterns[0].lanes.hat)).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
    song = edit(song, { type: 'fill', track: 'kick', every: 4, offset: 2 });
    expect(hits(song.patterns[0].lanes.kick)).toEqual([2, 6, 10, 14]);
    song = edit(song, { type: 'shift', track: 'kick', by: 1 });
    expect(hits(song.patterns[0].lanes.kick)).toEqual([3, 7, 11, 15]);
    song = edit(song, { type: 'shift', track: 'kick', by: -4 });
    expect(hits(song.patterns[0].lanes.kick)).toEqual([3, 7, 11, 15]);
    song = edit(song, { type: 'shift', track: 'kick', by: 1 });
    expect(hits(song.patterns[0].lanes.kick)).toEqual([0, 4, 8, 12]);
  });

  it('copies a pattern without sharing it', () => {
    let song = edit(newSong(), { type: 'step', track: 'snare', step: 4, vel: 1 });
    song = edit(song, { type: 'copy', from: 0, to: 3 });
    expect(song.current).toBe(3);
    song = edit(song, { type: 'step', track: 'snare', step: 12, vel: 1 });
    expect(hits(song.patterns[0].lanes.snare)).toEqual([4]);
    expect(hits(song.patterns[3].lanes.snare)).toEqual([4, 12]);
  });

  it('pastes a copied pattern into the open one, without sharing it', () => {
    let song = edit(newSong(), { type: 'fill', track: 'kick', every: 4 });
    const copied = structuredClone(song.patterns[0]);
    song = edit(song, { type: 'select', pattern: 6 });
    song = edit(song, { type: 'paste', pattern: copied });
    expect(hits(song.patterns[6].lanes.kick)).toEqual([0, 4, 8, 12]);
    song = edit(song, { type: 'step', track: 'kick', step: 0, vel: 0 });
    expect(hits(song.patterns[0].lanes.kick)).toEqual([0, 4, 8, 12]);
  });

  it('keeps values in range', () => {
    let song = edit(newSong(), { type: 'bpm', bpm: 500 });
    expect(song.bpm).toBe(200);
    song = edit(song, { type: 'swing', swing: -1 });
    expect(song.swing).toBe(0);
    song = edit(song, { type: 'track', track: 'bass', patch: { tune: 30.4, volume: 2 } });
    expect(song.tracks.find((t) => t.id === 'bass')).toMatchObject({ tune: 12, volume: 1 });
    expect(edit(song, { type: 'name', name: '   ' }).name).toBe('Новый бит');
  });

  it('solos one track at a time and silences the rest', () => {
    let song = edit(newSong(), { type: 'solo', track: 'kick' });
    song = edit(song, { type: 'solo', track: 'snare' });
    const t = (id: string) => song.tracks.find((x) => x.id === id)!;
    expect(audible(song, t('snare'))).toBe(true);
    expect(audible(song, t('kick'))).toBe(false);
    song = edit(song, { type: 'solo', track: 'snare' });
    song = edit(song, { type: 'track', track: 'kick', patch: { mute: true } });
    expect(audible(song, t('kick'))).toBe(false);
    expect(audible(song, t('hat'))).toBe(true);
  });

  it('clears one lane or the whole pattern', () => {
    let song = edit(newSong(), { type: 'fill', track: 'hat', every: 1 });
    song = edit(song, { type: 'fill', track: 'kick', every: 4 });
    song = edit(song, { type: 'clear', track: 'hat' });
    expect(hits(song.patterns[0].lanes.hat)).toEqual([]);
    expect(isEmpty(song, 0)).toBe(false);
    song = edit(song, { type: 'clear' });
    expect(isEmpty(song, 0)).toBe(true);
  });
});
