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
  color?: string;
  /** Pan knobs light up from the middle, not from the left. */
  bipolar?: boolean;
}

const SWEEP = 270;
const START = -135;

function arc(r: number, from: number, to: number) {
  const point = (deg: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return `${(r * Math.cos(rad)).toFixed(2)} ${(r * Math.sin(rad)).toFixed(2)}`;
  };
  const [a, b] = from < to ? [from, to] : [to, from];
  return `M ${point(a)} A ${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${point(b)}`;
}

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
  color = 'var(--accent)',
  bipolar,
}: Props) {
  const id = useId();
  const drag = useRef<{ y: number; value: number } | null>(null);
  const share = (value - min) / (max - min);
  const angle = START + share * SWEEP;
  const zero = bipolar ? START + ((0 - min) / (max - min)) * SWEEP : START;
  const r = 16;

  const set = (v: number) => {
    const snapped = Math.round(Math.min(max, Math.max(min, v)) / step) * step;
    if (snapped !== value) onChange(Number(snapped.toFixed(6)));
  };

  return (
    <div className={styles.knob} style={{ '--knob': color } as React.CSSProperties}>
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
        <svg viewBox="-22 -22 44 44" aria-hidden="true">
          <path d={arc(r + 3.5, START, START + SWEEP)} className={styles.track} />
          {Math.abs(angle - zero) > 0.5 && <path d={arc(r + 3.5, zero, angle)} className={styles.fill} />}
          <circle r={r - 1} className={styles.cap} />
          <line y1={-(r - 4)} y2={-(r - 10)} transform={`rotate(${angle})`} className={styles.pointer} />
        </svg>
      </div>
      <span id={id} className={styles.label}>
        {label}
      </span>
      <output className={styles.value}>{format(value)}</output>
    </div>
  );
}
