import type { Edit } from '@/music/edit';
import { randomLane, seeded } from '@/music/random';
import type { Song } from '@/music/types';
import { Icon, VoiceIcon } from './Icon';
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

/** The open track's strip: its sound on the knobs, and quick ways to fill, nudge or roll a new row. */
export function Inspector({ song, track: id, change, seal, audition }: Props) {
  const track = song.tracks.find((t) => t.id === id) ?? song.tracks[0];
  const lane = song.patterns[song.current].lanes[track.id];
  const knob = (key: 'volume' | 'pan' | 'tune' | 'decay') => (v: number) =>
    change({ type: 'track', track: track.id, patch: { [key]: v } }, `${track.id}.${key}`);
  const hits = lane.vel.filter(Boolean).length;

  return (
    <section
      className={styles.inspector}
      style={{ '--pad': track.color } as React.CSSProperties}
      aria-label={`Дорожка: ${track.name}`}
    >
      <header className={styles.head}>
        <span className={styles.tile}>
          <VoiceIcon voice={track.voice} size={24} />
        </span>
        <div>
          <h2>{track.name}</h2>
          <p>
            {hits}{' '}
            {hits % 10 === 1 && hits % 100 !== 11
              ? 'удар'
              : hits % 10 >= 2 && hits % 10 <= 4 && (hits % 100 < 12 || hits % 100 > 14)
                ? 'удара'
                : 'ударов'}{' '}
            в паттерне
          </p>
        </div>
      </header>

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
          color={track.color}
        />
        <Knob
          label="Панорама"
          value={track.pan}
          min={-1}
          max={1}
          reset={0}
          format={pan}
          onChange={knob('pan')}
          onCommit={seal}
          color={track.color}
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
          color={track.color}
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
          color={track.color}
        />
      </div>

      <div className={styles.tools}>
        <span className={styles.label}>Заполнить</span>
        {[1, 2, 4, 8].map((every) => (
          <button
            key={every}
            type="button"
            onClick={() => change({ type: 'fill', track: track.id, every })}
            title={`Удар на каждый ${every === 1 ? 'шаг' : `${every}-й шаг`}`}
          >
            1/{16 / every}
          </button>
        ))}
        <span className={styles.label}>Сдвиг</span>
        <button
          type="button"
          aria-label="Сдвинуть влево"
          onClick={() => change({ type: 'shift', track: track.id, by: -1 })}
        >
          <Icon name="left" size={14} />
        </button>
        <button
          type="button"
          aria-label="Сдвинуть вправо"
          onClick={() => change({ type: 'shift', track: track.id, by: 1 })}
        >
          <Icon name="right" size={14} />
        </button>
        <span className={styles.gap} />
        <button
          type="button"
          onClick={() =>
            change({ type: 'lane', track: track.id, lane: randomLane(track.voice, seeded(Date.now()), 0.5) })
          }
          title="Новый случайный ряд для этой дорожки"
        >
          <Icon name="dice" size={14} /> Случайно
        </button>
        <button type="button" onClick={() => change({ type: 'clear', track: track.id })} disabled={!hits}>
          <Icon name="trash" size={14} /> Очистить
        </button>
      </div>

      {track.voice === 'bass' && (
        <NoteRoll
          lane={lane}
          color={track.color}
          onSet={(step, note, vel) => {
            if (vel) {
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
