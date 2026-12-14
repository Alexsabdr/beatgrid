import { beforeEach, describe, expect, it } from 'vitest';
import { encodeSong } from '@/music/codec';
import { edit } from '@/music/edit';
import { newSong } from '@/music/kit';
import { saveWorking } from '@/lib/library';
import { initialSong } from './useBeat';

beforeEach(() => localStorage.clear());

describe('initialSong', () => {
  it('starts on the first preset the very first time', () => {
    expect(initialSong('')).toMatchObject({ fromLink: false, song: { name: 'Хаус' } });
  });

  it('brings back the beat left open last time', () => {
    saveWorking(edit(newSong('Вчерашний'), { type: 'bpm', bpm: 99 }));
    expect(initialSong('').song).toMatchObject({ name: 'Вчерашний', bpm: 99 });
  });

  it('prefers a link, and falls back quietly when the link is broken', () => {
    saveWorking(newSong('Свой'));
    expect(initialSong(`#b=${encodeSong(newSong('Чужой'))}`)).toMatchObject({
      fromLink: true,
      song: { name: 'Чужой' },
    });
    expect(initialSong('#b=сломано')).toMatchObject({ fromLink: false, song: { name: 'Свой' } });
  });
});
