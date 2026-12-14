import { beforeEach, describe, expect, it } from 'vitest';
import { edit } from '@/music/edit';
import { newSong } from '@/music/kit';
import { deleteBeat, listBeats, loadWorking, openBeat, saveBeat, saveWorking } from './library';

beforeEach(() => localStorage.clear());

describe('library', () => {
  it('brings back the beat that was open', () => {
    expect(loadWorking()).toBeNull();
    const song = edit(newSong(), { type: 'fill', track: 'kick', every: 4 });
    saveWorking(song);
    expect(loadWorking()!.patterns[0]).toEqual(song.patterns[0]);
  });

  it('survives a broken entry', () => {
    localStorage.setItem('beatgrid.working', '"мусор"');
    localStorage.setItem('beatgrid.library', '{');
    expect(loadWorking()).toBeNull();
    expect(listBeats()).toEqual([]);
  });

  it('lists saved beats newest first and replaces a beat saved under the same name', () => {
    saveBeat(newSong('Первый'), 1);
    saveBeat(newSong('Второй'), 2);
    const again = saveBeat(edit(newSong('Первый'), { type: 'bpm', bpm: 90 }), 3);
    const list = listBeats();
    expect(list.map((b) => b.name)).toEqual(['Первый', 'Второй']);
    expect(openBeat(list[0]).bpm).toBe(90);
    deleteBeat(again.id);
    expect(listBeats().map((b) => b.name)).toEqual(['Второй']);
  });
});
