import { useRef } from 'react';
import type { StepEvent } from '@/music/timing';
import { BPM_MAX, BPM_MIN, PATTERN_NAMES, SWING_MAX, type Song } from '@/music/types';
import styles from './Display.module.css';
import { Scope } from './Scope';

interface Props {
  song: Song;
  playhead: StepEvent | null;
  analyser: AnalyserNode | null;
  onTempo: (bpm: number) => void;
  onSwing: (swing: number) => void;
  onCommit: () => void;
  onTap: () => void;
}

/** Digits over their own unlit segments, like a real display: "8" ghosts sit behind every figure. */
function Digits({ value, width, ghost = '8' }: { value: string; width: number; ghost?: string }) {
  return (
    <span className={styles.digits} data-ghost={ghost.repeat(width)}>
      {value.padStart(width, ' ')}
    </span>
  );
}

/** A number you turn by dragging up and down on it, as on a hardware display. */
function DragValue({
  label,
  value,
  min,
  max,
  step,
  text,
  onChange,
  onCommit,
  children,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  text: string;
  onChange: (v: number) => void;
  onCommit: () => void;
  children: React.ReactNode;
}) {
  const drag = useRef<{ y: number; value: number } | null>(null);
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v / step) * step)));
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
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { y: e.clientY, value };
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        // one step per 4 px; Shift for fine work
        set(drag.current.value + ((drag.current.y - e.clientY) / (e.shiftKey ? 16 : 4)) * step);
      }}
      onPointerUp={() => {
        drag.current = null;
        onCommit();
      }}
      onWheel={(e) => {
        set(value + (e.deltaY < 0 ? step : -step));
        onCommit();
      }}
      onKeyDown={(e) => {
        const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
        if (by === undefined) return;
        e.preventDefault();
        set(value + by * step * (e.shiftKey ? 10 : 1));
        onCommit();
      }}
    >
      {children}
    </div>
  );
}

export function Display({ song, playhead, analyser, onTempo, onSwing, onCommit, onTap }: Props) {
  const bar = playhead ? playhead.bar + 1 : 1;
  const beat = playhead ? Math.floor(playhead.step / 4) + 1 : 1;
  const sixteenth = playhead ? (playhead.step % 4) + 1 : 1;
  const playing = playhead?.pattern ?? song.current;
  const chainPos = playhead && song.mode === 'chain' ? playhead.bar % song.chain.length : -1;

  return (
    <div className={styles.display} data-playing={playhead ? true : undefined}>
      <div className={styles.cell}>
        <span className={styles.caption}>Такт · доля · шаг</span>
        <span className={styles.big} aria-label={`Такт ${bar}, доля ${beat}, шаг ${sixteenth}`}>
          <Digits value={String(bar).padStart(3, '0')} width={3} />
          <i className={styles.dot} />
          <Digits value={String(beat)} width={1} />
          <i className={styles.dot} />
          <Digits value={String(sixteenth)} width={1} />
        </span>
      </div>

      <div className={styles.cell}>
        <span className={styles.caption}>
          Темп
          <button type="button" className={styles.tap} onClick={onTap} title="Стучите в такт, чтобы задать темп">
            Тап
          </button>
        </span>
        <DragValue
          label="Темп"
          value={song.bpm}
          min={BPM_MIN}
          max={BPM_MAX}
          step={1}
          text={`${song.bpm} ударов в минуту`}
          onChange={onTempo}
          onCommit={onCommit}
        >
          <span className={styles.big}>
            <Digits value={String(song.bpm)} width={3} />
          </span>
        </DragValue>
      </div>

      <div className={styles.cell}>
        <span className={styles.caption}>Свинг</span>
        <DragValue
          label="Свинг"
          value={Math.round(song.swing * 100)}
          min={0}
          max={SWING_MAX * 100}
          step={1}
          text={`${Math.round(song.swing * 100)}%`}
          onChange={(v) => onSwing(v / 100)}
          onCommit={onCommit}
        >
          <span className={styles.mid}>
            <Digits value={String(Math.round(song.swing * 100))} width={2} />
            <small>%</small>
          </span>
        </DragValue>
      </div>

      <div className={styles.cell}>
        <span className={styles.caption}>{song.mode === 'chain' ? 'Песня' : 'Паттерн'}</span>
        {song.mode === 'chain' ? (
          <span className={styles.chain} aria-label={`Цепочка: ${song.chain.map((p) => PATTERN_NAMES[p]).join(', ')}`}>
            {song.chain.slice(0, 12).map((p, i) => (
              <b key={i} data-on={i === chainPos || undefined}>
                {PATTERN_NAMES[p]}
              </b>
            ))}
            {song.chain.length > 12 && <b>…</b>}
          </span>
        ) : (
          <span className={styles.big}>
            <Digits value={PATTERN_NAMES[playing]} width={1} />
          </span>
        )}
      </div>

      <div className={`${styles.cell} ${styles.scopeCell}`}>
        <Scope analyser={analyser} active={!!playhead} />
      </div>
    </div>
  );
}
