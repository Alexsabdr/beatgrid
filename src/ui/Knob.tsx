import { useId, useRef } from 'react';
import styles from './Knob.module.css';

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  /** Where a double click sends it back to. */
  reset: number;
  step?: number;
  /** How the value reads aloud and in the little readout. */
  format: (v: number) => string;
  onChange: (v: number) => void;
  /** End of a turn: one undo step per turn, however many values it passed through. */
  onCommit?: () => void;
  size?: number;
  /** Pan knobs light up from the middle, not from the left. */
  bipolar?: boolean;
}

const SWEEP = 270;
const START = -135;
const TICKS = Array.from({ length: 11 }, (_, i) => i);
/** Knurling on the cap's edge, every 15 degrees. */
const GRIP = Array.from({ length: 24 }, (_, i) => i * 15);

/**
 * A rotary control. Dragging up turns it right; Shift makes the drag fine. The wheel and arrow keys step
 * it, Home and End jump to the ends, a double click resets. To a screen reader it is a slider.
 */
export function Knob({
  label,
  value,
  min,
  max,
  reset,
  step = 0.01,
  format,
  onChange,
  onCommit,
  size = 44,
  bipolar,
}: Props) {
  const id = useId().replace(/:/g, '');
  const drag = useRef<{ y: number; value: number } | null>(null);
  const share = (value - min) / (max - min);
  const angle = START + share * SWEEP;

  const set = (v: number) => {
    const snapped = Math.round(Math.min(max, Math.max(min, v)) / step) * step;
    if (snapped !== value) onChange(Number(snapped.toFixed(6)));
  };

  return (
    <div className={styles.knob}>
      <div
        role="slider"
        tabIndex={0}
        aria-labelledby={id}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={format(value)}
        className={styles.dial}
        style={{ width: size, height: size }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.focus();
          drag.current = { y: e.clientY, value };
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          // 160 px of travel for the whole range, ten times finer with Shift
          const range = (max - min) * (e.shiftKey ? 0.1 : 1);
          set(drag.current.value + ((drag.current.y - e.clientY) / 160) * range);
        }}
        onPointerUp={() => {
          drag.current = null;
          onCommit?.();
        }}
        onPointerCancel={() => {
          drag.current = null;
          onCommit?.();
        }}
        onDoubleClick={() => {
          set(reset);
          onCommit?.();
        }}
        onWheel={(e) => {
          set(value + (e.deltaY < 0 ? step : -step) * (e.shiftKey ? 1 : 5));
          onCommit?.();
        }}
        onKeyDown={(e) => {
          const big = (max - min) / 10;
          const moves: Record<string, number> = {
            ArrowUp: step,
            ArrowRight: step,
            ArrowDown: -step,
            ArrowLeft: -step,
            PageUp: big,
            PageDown: -big,
          };
          if (e.key in moves) set(value + moves[e.key] * (e.shiftKey ? 10 : 1));
          else if (e.key === 'Home') set(min);
          else if (e.key === 'End') set(max);
          else return;
          e.preventDefault();
          onCommit?.();
        }}
      >
        <svg viewBox="-24 -24 48 48" aria-hidden="true">
          {/* the scale is printed on the panel, so it does not turn with the cap */}
          {TICKS.map((t) => (
            <line
              key={t}
              y1={-21}
              y2={t === 0 || t === 10 || (bipolar && t === 5) ? -17.5 : -19}
              transform={`rotate(${START + (t / 10) * SWEEP})`}
              className={styles.tick}
            />
          ))}
          <g transform={`rotate(${angle})`}>
            <circle r={15} className={styles.skirt} />
            {GRIP.map((g) => (
              <line key={g} y1={-15} y2={-13.2} transform={`rotate(${g})`} className={styles.grip} />
            ))}
            <circle r={11.5} fill={`url(#${id}-cap)`} className={styles.cap} />
            <line y1={-14.5} y2={-7} className={styles.pointer} />
          </g>
          <defs>
            <radialGradient id={`${id}-cap`} cx="40%" cy="30%" r="80%">
              <stop offset="0" stopColor="#4a4641" />
              <stop offset="1" stopColor="#1f1d1b" />
            </radialGradient>
          </defs>
        </svg>
      </div>
      <span id={id} className={styles.label}>
        {label}
      </span>
      <output className={styles.value}>{format(value)}</output>
    </div>
  );
}
