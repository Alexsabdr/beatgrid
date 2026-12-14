import { useEffect, useRef, useState } from 'react';
import { deleteBeat, listBeats, openBeat, saveBeat, type SavedBeat } from '@/lib/library';
import { newSong } from '@/music/kit';
import { PRESETS } from '@/music/presets';
import type { Song } from '@/music/types';
import { Icon } from './Icon';
import styles from './Library.module.css';

interface Props {
  song: Song;
  onOpen: (song: Song, label: string) => void;
  onClose: () => void;
  say: (text: string) => void;
}

const date = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/**
 * Saved beats and the starting presets, on a card that slides out of the machine like a patch sheet.
 * Escape or a click outside puts it away; focus goes back where it was.
 */
export function Library({ song, onOpen, onClose, say }: Props) {
  const [beats, setBeats] = useState<SavedBeat[]>(() => listBeats());
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    card.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const onDown = (e: PointerEvent) => {
      if (card.current && !card.current.contains(e.target as Node)) onClose();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
      back?.focus();
    };
  }, [onClose]);

  return (
    <div className={styles.card} ref={card} role="dialog" aria-label="Библиотека битов">
      <section>
        <h3>Мои биты</h3>
        <button
          type="button"
          className={styles.save}
          onClick={() => {
            saveBeat(song);
            setBeats(listBeats());
            say(`«${song.name}» сохранён`);
          }}
        >
          <Icon name="save" size={15} /> Сохранить «{song.name}»
        </button>
        {beats.length ? (
          <ul>
            {beats.map((beat) => (
              <li key={beat.id}>
                <button
                  type="button"
                  className={styles.item}
                  onClick={() => onOpen(openBeat(beat), `Открыт «${beat.name}»`)}
                >
                  <b>{beat.name}</b>
                  <span>
                    {beat.bpm} уд/мин · {date.format(beat.savedAt)}
                  </span>
                </button>
                <button
                  type="button"
                  className={styles.remove}
                  aria-label={`Удалить «${beat.name}»`}
                  onClick={() => {
                    if (!window.confirm(`Удалить «${beat.name}»?`)) return;
                    deleteBeat(beat.id);
                    setBeats(listBeats());
                  }}
                >
                  <Icon name="trash" size={14} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>Пока пусто. Сохранённые биты живут в этом браузере.</p>
        )}
      </section>

      <section>
        <h3>Заготовки</h3>
        <ul>
          {PRESETS.map((preset) => (
            <li key={preset.id}>
              <button
                type="button"
                className={styles.item}
                onClick={() => onOpen(preset.build(), `Заготовка «${preset.title}»`)}
              >
                <b>{preset.title}</b>
              </button>
            </li>
          ))}
          <li>
            <button type="button" className={styles.item} onClick={() => onOpen(newSong(), 'Чистый бит')}>
              <b>Чистый лист</b>
              <span>все паттерны пустые</span>
            </button>
          </li>
        </ul>
      </section>
    </div>
  );
}
