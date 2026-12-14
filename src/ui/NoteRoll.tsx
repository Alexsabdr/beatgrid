import type { Lane } from '@/music/types';
import styles from './NoteRoll.module.css';

const NAMES = ['A', 'A♯', 'B', 'C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯'];
/** One octave and the note above it, from the bass's own A. */
const ROWS = Array.from({ length: 13 }, (_, i) => 12 - i);

export const noteName = (n: number) => NAMES[((n % 12) + 12) % 12] + (n >= 12 ? '²' : '');

/**
 * A small piano roll for a pitched track: a column per step, a row per semitone. Click to put a note there,
 * click the same cell again to rest.
 */
export function NoteRoll({
  lane,
  color,
  label,
  onSet,
}: {
  lane: Lane;
  color: string;
  label: string;
  onSet: (step: number, note: number, on: boolean) => void;
}) {
  return (
    <div className={styles.roll} style={{ '--pad': color } as React.CSSProperties} role="grid" aria-label={label}>
      {ROWS.map((note) => (
        <div
          key={note}
          role="row"
          className={styles.row}
          data-black={NAMES[((note % 12) + 12) % 12].includes('♯') || undefined}
        >
          <span role="rowheader" className={styles.key}>
            {noteName(note)}
          </span>
          {lane.vel.map((vel, step) => {
            const on = vel > 0 && lane.note[step] === note;
            return (
              <button
                key={step}
                type="button"
                role="gridcell"
                className={styles.cell}
                data-on={on || undefined}
                data-beat={step % 4 === 0 || undefined}
                aria-pressed={on}
                aria-label={`Шаг ${step + 1}, ${noteName(note)}`}
                onClick={() => onSet(step, note, !on)}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
