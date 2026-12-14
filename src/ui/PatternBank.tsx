import { isEmpty, type Edit } from '@/music/edit';
import type { StepEvent } from '@/music/timing';
import { PATTERN_NAMES, type Song } from '@/music/types';
import { Icon } from './Icon';
import styles from './PatternBank.module.css';

interface Props {
  song: Song;
  playhead: StepEvent | null;
  change: (edit: Edit) => void;
  /** Rolls a whole new pattern; lives with the app so it is one undo step. */
  onRandom?: () => void;
}

/**
 * Eight pattern slots and the song chain. A click opens a pattern; Alt+click copies the open one into it.
 * In song mode a click also appends the pattern to the chain, so a song is built by playing it in.
 */
export function PatternBank({ song, playhead, change, onRandom }: Props) {
  const chainMode = song.mode === 'chain';
  return (
    <section className={styles.bank} aria-label="Паттерны">
      <div className={styles.modes} role="radiogroup" aria-label="Что играть">
        {(
          [
            ['pattern', 'Паттерн'],
            ['chain', 'Песня'],
          ] as const
        ).map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={song.mode === mode}
            onClick={() => change({ type: 'mode', mode })}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={styles.slots}>
        {song.patterns.map((_, i) => (
          <button
            key={i}
            type="button"
            className={styles.slot}
            aria-pressed={song.current === i}
            aria-label={`Паттерн ${PATTERN_NAMES[i]}${isEmpty(song, i) ? ', пустой' : ''}`}
            data-filled={!isEmpty(song, i) || undefined}
            data-playing={playhead?.pattern === i || undefined}
            // opened while another one plays: it is next, and starts when the bar is over
            data-queued={
              (playhead && song.mode === 'pattern' && song.current === i && playhead.pattern !== i) || undefined
            }
            title={
              chainMode
                ? 'Shift+щелчок — дописать в песню; Alt+щелчок — скопировать сюда'
                : 'Alt+щелчок — скопировать открытый паттерн сюда'
            }
            onClick={(e) => {
              if (e.altKey) change({ type: 'copy', from: song.current, to: i });
              // in song mode Shift+click writes the pattern onto the end of the tape
              else if (e.shiftKey && chainMode) change({ type: 'chain', chain: [...song.chain, i] });
              else change({ type: 'select', pattern: i });
            }}
          >
            {PATTERN_NAMES[i]}
          </button>
        ))}
      </div>

      <div className={styles.patternKeys}>
        {onRandom && (
          <button
            type="button"
            className="key"
            onClick={onRandom}
            aria-label={`Случайный паттерн ${PATTERN_NAMES[song.current]}`}
          >
            <span>
              <Icon name="dice" size={15} />
            </span>
            <small>Случ.</small>
          </button>
        )}
        <button
          type="button"
          className="key"
          disabled={isEmpty(song, song.current)}
          onClick={() => change({ type: 'clear' })}
          aria-label={`Очистить паттерн ${PATTERN_NAMES[song.current]}`}
        >
          <span>
            <Icon name="trash" size={15} />
          </span>
          <small>Сброс</small>
        </button>
      </div>

      {chainMode && (
        <div className={styles.chain}>
          <ol aria-label="Цепочка песни">
            {song.chain.map((p, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-label={`Убрать ${PATTERN_NAMES[p]} с места ${i + 1}`}
                  title="Убрать из цепочки"
                  data-on={playhead && playhead.bar % song.chain.length === i ? true : undefined}
                  onClick={() =>
                    song.chain.length > 1 && change({ type: 'chain', chain: song.chain.filter((_, j) => j !== i) })
                  }
                >
                  {PATTERN_NAMES[p]}
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            className={styles.add}
            onClick={() => change({ type: 'chain', chain: [...song.chain, song.current] })}
          >
            <Icon name="plus" size={14} /> {PATTERN_NAMES[song.current]}
          </button>
        </div>
      )}
    </section>
  );
}
