import { edit } from './edit';
import { newSong } from './kit';
import type { Song, Velocity } from './types';

/**
 * Starting beats written as text, one row per track: `x` a hit, `X` an accent, `.` a rest.
 * Bass rows may carry notes after a bar: `x...|0 0 0 0 7 …` — one number per step.
 */
type Rows = Record<string, string>;

function parseRow(row: string): { vel: Velocity[]; note: number[] } {
  const [hitsPart, notesPart] = row.split('|');
  const hits = hitsPart.replace(/\s/g, '');
  const vel = [...hits].map((c) => (c === 'X' ? 2 : c === 'x' ? 1 : 0) as Velocity);
  const notes = notesPart ? notesPart.trim().split(/\s+/).map(Number) : [];
  return { vel, note: vel.map((_, i) => notes[i] ?? 0) };
}

function build(name: string, bpm: number, swing: number, patterns: Rows[], chain: number[]): Song {
  let song: Song = { ...newSong(name), bpm, swing, chain, mode: chain.length > 1 ? 'chain' : 'pattern' };
  patterns.forEach((rows, p) => {
    song = edit(song, { type: 'select', pattern: p });
    for (const [track, row] of Object.entries(rows)) song = edit(song, { type: 'lane', track, lane: parseRow(row) });
  });
  return edit(song, { type: 'select', pattern: 0 });
}

export interface Preset {
  id: string;
  title: string;
  build: () => Song;
}

export const PRESETS: Preset[] = [
  {
    id: 'house',
    title: 'Хаус 124',
    build: () =>
      build(
        'Хаус',
        124,
        0.08,
        [
          {
            kick: 'X... x... X... x...',
            clap: '.... x... .... x...',
            hat: '..x. ..x. ..x. ..xx',
            open: '..x. .... ..x. ....',
            bass: '..x. .x.. ..x. .xx.|0 0 0 0 0 12 0 0 0 0 5 0 0 7 10 0',
          },
          {
            kick: 'X... x... X... x...',
            clap: '.... x... .... x.x.',
            hat: 'x.x. x.x. x.x. x.xx',
            open: '..x. ..x. ..x. ..x.',
            rim: '...x .... ..x. ....',
            bass: '..x. .x.. ..x. .xx.|0 0 0 0 0 12 0 0 0 0 3 0 0 5 7 0',
          },
        ],
        [0, 0, 1, 1],
      ),
  },
  {
    id: 'boombap',
    title: 'Хип-хоп 90',
    build: () =>
      build(
        'Хип-хоп',
        90,
        0.28,
        [
          {
            kick: 'X... ...x ..x. ....',
            snare: '.... X... .... X...',
            hat: 'x.x. x.x. x.x. x.x.',
            rim: '.... .... ...x ....',
            bass: 'x... ...x ..x. ....|0 0 0 0 0 0 0 -2 0 0 3 0 0 0 0 0',
          },
        ],
        [0],
      ),
  },
  {
    id: 'breaks',
    title: 'Брейкбит 136',
    build: () =>
      build(
        'Брейкбит',
        136,
        0,
        [
          {
            kick: 'X... .... ..x. .x..',
            snare: '.... X..x .x.. X...',
            hat: 'x.xx x.x. x.xx x.x.',
            open: '.... .... .... ..x.',
            tom: '.... .... .... ...x',
          },
        ],
        [0],
      ),
  },
  {
    id: 'electro',
    title: 'Электро 118',
    build: () =>
      build(
        'Электро',
        118,
        0,
        [
          {
            kick: 'X... .... ..X. ....',
            snare: '.... X... .... X...',
            clap: '.... x... .... x...',
            hat: 'xxxx xxxx xxxx xxxx',
            tom: '.... .... .... .x.x',
            bass: 'x.x. ..x. x.x. ..x.|0 0 0 0 0 0 7 0 0 0 5 0 0 0 3 0',
          },
        ],
        [0],
      ),
  },
  {
    id: 'dnb',
    title: 'Драм-н-бейс 172',
    build: () =>
      build(
        'Драм-н-бейс',
        172,
        0,
        [
          {
            kick: 'X... .... ..x. ....',
            snare: '.... X... .... X..x',
            hat: 'x.x. x.xx x.x. x.x.',
            rim: '.... ..x. .... ....',
            bass: 'x... .... ..x. ..x.|0 0 0 0 0 0 0 0 0 0 -2 0 0 0 3 0',
          },
          {
            kick: 'X... .... ..x. .x..',
            snare: '.... X... .x.. X...',
            hat: 'x.x. x.x. x.xx x.x.',
            tom: '.... .... .... .xxx|0 0 0 0 0 0 0 0 0 0 0 0 0 7 4 0',
            bass: 'x... .... ..x. ....|0 0 0 0 0 0 0 0 0 0 5 0 0 0 0 0',
          },
        ],
        [0, 0, 0, 1],
      ),
  },
  {
    id: 'trap',
    title: 'Трэп 140',
    build: () =>
      build(
        'Трэп',
        140,
        0,
        [
          {
            kick: 'X... .... ..x. ....',
            snare: '.... .... X... ....',
            clap: '.... .... x... ....',
            hat: 'x.x. x.x. xxxx x.xx',
            open: '.... ..x. .... ....',
            bass: 'X... .... ..x. ...x|0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5',
          },
        ],
        [0],
      ),
  },
];
