import { useState } from 'react';
import type { Edit } from '@/music/edit';
import { PITCHED } from '@/music/kit';
import { randomLane, seeded } from '@/music/random';
import type { Song } from '@/music/types';
import { Icon } from './Icon';
import styles from './Inspector.module.css';
import { Knob } from './Knob';
import { NoteRoll } from './NoteRoll';

interface Props {
  song: Song;
  track: string;
  change: (edit: Edit, group?: string) => void;
  seal: () => void;
  audition: (track: string, vel: 1 | 2, note?: number) => void;
}

const percent = (v: number) => `${Math.round(v * 100)}`;
const pan = (v: number) => (Math.abs(v) < 0.005 ? 'C' : v < 0 ? `L${Math.round(-v * 100)}` : `R${Math.round(v * 100)}`);
const semitones = (v: number) => (v > 0 ? `+${v}` : `${v}`);

export const hitsText = (n: number) => {
  const tail = n % 100;
  const word =
    n % 10 === 1 && tail !== 11 ? 'удар' : n % 10 >= 2 && n % 10 <= 4 && (tail < 12 || tail > 14) ? 'удара' : 'ударов';
  return `${n} ${word}`;
};

/** The open track's section of the panel: its sound on four knobs, and quick ways to fill or nudge its row. */
export function Inspector({ song, track: id, change, seal, audition }: Props) {
  // how busy a rolled row is, around the voice's own habit; a setting of the panel, not of the beat
  const [density, setDensity] = useState(0.5);
  const track = song.tracks.find((t) => t.id === id) ?? song.tracks[0];
  const lane = song.patterns[song.current].lanes[track.id];
  const knob = (key: 'volume' | 'pan' | 'tune' | 'decay') => (v: number) =>
    change({ type: 'track', track: track.id, patch: { [key]: v } }, `${track.id}.${key}`);
  const hits = lane.vel.filter(Boolean).length;

  return (
    <section
      className={`frame ${styles.inspector}`}
      style={{ '--pad': track.color } as React.CSSProperties}
      aria-labelledby="voice-legend"
    >
      <h2 className="legend" id="voice-legend">
        Голос · {track.name}
      </h2>

      <div className={styles.knobs}>
        <Knob
          label="Громк."
          value={track.volume}
          min={0}
          max={1}
          reset={0.8}
          format={percent}
          onChange={knob('volume')}
          onCommit={seal}
        />
        <Knob
          label="Панор."
          value={track.pan}
          min={-1}
          max={1}
          reset={0}
          format={pan}
          onChange={knob('pan')}
          onCommit={seal}
          bipolar
        />
        <Knob
          label="Строй"
          value={track.tune}
          min={-12}
          max={12}
          step={1}
          reset={0}
          format={semitones}
          onChange={(v) => {
            knob('tune')(v);
            audition(track.id, 2);
          }}
          onCommit={seal}
          bipolar
        />
        <Knob
          label="Длина"
          value={track.decay}
          min={0.25}
          max={2}
          reset={1}
          format={(v) => `${v.toFixed(2)}×`}
          onChange={knob('decay')}
          onCommit={seal}
        />
      </div>

      <div className={styles.tools}>
        <div className={styles.group}>
          {[1, 2, 4, 8].map((every) => (
            <button
              key={every}
              type="button"
              className="key"
              onClick={() => change({ type: 'fill', track: track.id, every })}
              aria-label={`Заполнить: удар на каждый ${every === 1 ? 'шаг' : `${every}-й шаг`}`}
            >
              <span>1/{16 / every}</span>
              {every === 1 && <small>Заполнить</small>}
            </button>
          ))}
        </div>
        <div className={styles.group}>
          <button
            type="button"
            className="key"
            aria-label="Сдвинуть влево"
            onClick={() => change({ type: 'shift', track: track.id, by: -1 })}
          >
            <span>
              <Icon name="left" size={14} />
            </span>
            <small>Сдвиг</small>
          </button>
          <button
            type="button"
            className="key"
            aria-label="Сдвинуть вправо"
            onClick={() => change({ type: 'shift', track: track.id, by: 1 })}
          >
            <span>
              <Icon name="right" size={14} />
            </span>
          </button>
        </div>
        <div className={styles.group}>
          <button
            type="button"
            className="key"
            onClick={() =>
              change({ type: 'lane', track: track.id, lane: randomLane(track.voice, seeded(Date.now()), density) })
            }
            aria-label="Новый случайный ряд для дорожки"
          >
            <span>
              <Icon name="dice" size={15} />
            </span>
            <small>Случ.</small>
          </button>
          <button
            type="button"
            className="key"
            onClick={() => change({ type: 'clear', track: track.id })}
            disabled={!hits}
            aria-label="Очистить дорожку"
          >
            <span>
              <Icon name="trash" size={15} />
            </span>
            <small>Сброс</small>
          </button>
        </div>
      </div>

      <div className={styles.density}>
        <Knob
          label="Плотн."
          value={density}
          min={0}
          max={1}
          reset={0.5}
          size={36}
          format={percent}
          onChange={setDensity}
        />
        <p>Насколько густо «Случ.» заполняет ряд</p>
      </div>

      <p className={styles.count}>{hitsText(hits)} в паттерне</p>

      {PITCHED.has(track.voice) && (
        <NoteRoll
          label={`Ноты: ${track.name}`}
          lane={lane}
          color={track.color}
          onSet={(step, note, on) => {
            if (on) {
              change({ type: 'note', track: track.id, step, note }, 'roll');
              change({ type: 'step', track: track.id, step, vel: lane.vel[step] || 1 }, 'roll');
              audition(track.id, 2, note);
            } else change({ type: 'step', track: track.id, step, vel: 0 }, 'roll');
            seal();
          }}
        />
      )}
    </section>
  );
}
