import { useRef } from 'react';
import type { StepEvent } from '@/music/timing';
import { BPM_MAX, BPM_MIN, PATTERN_NAMES, SWING_MAX, type Song } from '@/music/types';
import styles from './Display.module.css';
import { Segments } from './Segments';

interface Props {
  song: Song;
  playhead: StepEvent | null;
  onTempo: (bpm: number) => void;
  onSwing: (swing: number) => void;
  onCommit: () => void;
}

/** A number you turn by dragging up and down on it, as on a hardware display. */
function DragValue({
  label,
  value,
  min,
  max,
  reset,
  text,
  onChange,
  onCommit,
  children,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  /** Where a double click sends it back to. */
  reset: number;
  text: string;
  onChange: (v: number) => void;
  onCommit: () => void;
  children: React.ReactNode;
}) {
  const drag = useRef<{ y: number; value: number } | null>(null);
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v))));
  return (
    <div
      className={styles.drag}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={text}
      title="Тяните вверх или вниз; двойной щелчок — сброс"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { y: e.clientY, value };
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        // one unit per 4 px; Shift for fine work
        set(drag.current.value + (drag.current.y - e.clientY) / (e.shiftKey ? 16 : 4));
      }}
      onPointerUp={() => {
        drag.current = null;
        onCommit();
      }}
      onDoubleClick={() => {
        set(reset);
        onCommit();
      }}
      onWheel={(e) => {
        set(value + (e.deltaY < 0 ? 1 : -1));
        onCommit();
      }}
      onKeyDown={(e) => {
        const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
        if (by === undefined) return;
        e.preventDefault();
        set(value + by * (e.shiftKey ? 10 : 1));
        onCommit();
      }}
    >
      {children}
    </div>
  );
}

/**
 * The LED display: position, tempo, swing and pattern behind one strip of smoked glass. The captions are
 * printed on the panel above the window, the way a real front panel is laid out.
 */
export function Display({ song, playhead, onTempo, onSwing, onCommit }: Props) {
  const bar = playhead ? playhead.bar + 1 : 1;
  const beat = playhead ? Math.floor(playhead.step / 4) + 1 : 1;
  const step = playhead ? (playhead.step % 4) + 1 : 1;
  const pattern = PATTERN_NAMES[playhead?.pattern ?? song.current];
  const swing = Math.round(song.swing * 100);

  return (
    <div className={styles.display}>
      <div className={styles.captions} aria-hidden="true">
        <span style={{ gridColumn: 'pos' }}>Такт · доля · шаг</span>
        <span style={{ gridColumn: 'tempo' }}>Темп</span>
        <span style={{ gridColumn: 'swing' }}>Свинг</span>
        <span style={{ gridColumn: 'pattern' }}>{song.mode === 'chain' ? 'Песня' : 'Паттерн'}</span>
      </div>
      <div className={styles.glass}>
        <span className={styles.pos}>
          <Segments text={String(bar % 1000).padStart(3, '0')} label={`Такт ${bar}, доля ${beat}, шаг ${step}`} />
          <i className={styles.point} />
          <Segments text={String(beat)} />
          <i className={styles.point} />
          <Segments text={String(step)} />
        </span>
        <DragValue
          label="Темп"
          value={song.bpm}
          min={BPM_MIN}
          max={BPM_MAX}
          reset={120}
          text={`${song.bpm} ударов в минуту`}
          onChange={onTempo}
          onCommit={onCommit}
        >
          <Segments text={String(song.bpm).padStart(3, ' ')} />
        </DragValue>
        <DragValue
          label="Свинг"
          value={swing}
          min={0}
          max={SWING_MAX * 100}
          reset={0}
          text={`${swing}%`}
          onChange={(v) => onSwing(v / 100)}
          onCommit={onCommit}
        >
          <Segments text={String(swing).padStart(2, '0')} />
        </DragValue>
        <span className={styles.pattern}>
          <Segments text={pattern} label={`Паттерн ${pattern}`} />
        </span>
      </div>
    </div>
  );
}
