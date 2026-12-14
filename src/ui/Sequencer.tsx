import { useRef, useState } from 'react';
import type { Edit } from '@/music/edit';
import { audible } from '@/music/edit';
import type { StepEvent } from '@/music/timing';
import { PITCHED } from '@/music/kit';
import { STEPS, type Song, type Velocity } from '@/music/types';
import { VoiceIcon } from './Icon';
import styles from './Sequencer.module.css';

interface Props {
  song: Song;
  playhead: StepEvent | null;
  selected: string;
  onSelect: (track: string) => void;
  change: (edit: Edit, group?: string) => void;
  seal: () => void;
  audition: (track: string, vel: 1 | 2, note?: number) => void;
  /** The last track played by hand; its tile blinks. */
  flash?: { track: string; n: number } | null;
}

const BEATS = [0, 1, 2, 3];

const describe = (vel: Velocity) => (vel === 2 ? 'акцент' : vel === 1 ? 'удар' : 'пусто');

/**
 * The step grid. Press a pad and drag across the row or down the column to paint: the first pad decides
 * whether the drag sets or clears, so one gesture never does both. A right click, or Shift, makes an accent.
 * Arrows walk the pads, Enter toggles, A accents.
 */
export function Sequencer({ song, playhead, selected, onSelect, change, seal, audition, flash }: Props) {
  const pattern = song.patterns[song.current];
  const paint = useRef<Velocity | null>(null);
  const [focus, setFocus] = useState({ row: 0, col: 0 });
  const now = playhead && playhead.pattern === song.current ? playhead.step : -1;
  const solo = song.tracks.some((t) => t.solo);

  const set = (track: string, step: number, vel: Velocity, group = 'paint') => {
    const lane = pattern.lanes[track];
    if (!lane || lane.vel[step] === vel) return;
    change({ type: 'step', track, step, vel }, group);
    // you hear the pad you switch on, unless the beat is already playing it
    if (vel && !playhead) audition(track, vel, lane.note[step]);
  };

  const padAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-step]');
    return el ? { track: el.dataset.track!, step: Number(el.dataset.step) } : null;
  };

  const moveFocus = (grid: HTMLElement, row: number, col: number) => {
    const next = {
      row: (row + song.tracks.length) % song.tracks.length,
      col: (col + STEPS) % STEPS,
    };
    setFocus(next);
    grid.querySelector<HTMLElement>(`[data-row="${next.row}"][data-step="${next.col}"]`)?.focus();
  };

  return (
    <section
      className={styles.sequencer}
      // swing is visible too: every second key leans late by the same share of a step
      style={{ '--swing': song.swing } as React.CSSProperties}
      aria-label={`Паттерн ${'ABCDEFGH'[song.current]}`}
    >
      <div className={styles.ruler} aria-hidden="true">
        <span className={styles.rulerHead}>Дорожка</span>
        {BEATS.map((beat) => (
          <span key={beat} className={styles.beat} data-n={beat + 1}>
            {Array.from({ length: 4 }, (_, i) => (
              <i key={i} className={styles.led} data-on={beat * 4 + i === now || undefined} />
            ))}
          </span>
        ))}
      </div>

      <div
        className={styles.grid}
        onPointerMove={(e) => {
          if (paint.current === null) return;
          const pad = padAt(e.clientX, e.clientY);
          if (pad) set(pad.track, pad.step, paint.current);
        }}
        onPointerUp={() => {
          if (paint.current === null) return;
          paint.current = null;
          seal();
        }}
        onPointerCancel={() => {
          paint.current = null;
          seal();
        }}
        onKeyDown={(e) => {
          const target = e.target as HTMLElement;
          if (!target.dataset.step) return;
          const row = Number(target.dataset.row);
          const col = Number(target.dataset.step);
          const moves: Record<string, [number, number]> = {
            ArrowUp: [-1, 0],
            ArrowDown: [1, 0],
            ArrowLeft: [0, -1],
            ArrowRight: [0, 1],
          };
          if (e.key in moves) {
            const [dr, dc] = moves[e.key];
            moveFocus(e.currentTarget, row + dr, col + dc * (e.altKey ? 4 : 1));
          } else if (e.key === 'Home' || e.key === 'End') {
            moveFocus(e.currentTarget, row, e.key === 'Home' ? 0 : STEPS - 1);
          } else if (e.key === 'a' || e.key === 'ф') {
            const track = song.tracks[row].id;
            const vel = pattern.lanes[track].vel[col];
            set(track, col, vel === 2 ? 1 : 2, 'key');
            seal();
          } else return;
          e.preventDefault();
        }}
      >
        {song.tracks.map((track, row) => {
          const lane = pattern.lanes[track.id];
          const quiet = !audible(song, track);
          return (
            <div
              key={track.id}
              className={styles.row}
              data-selected={track.id === selected || undefined}
              data-quiet={quiet || undefined}
              style={{ '--pad': track.color } as React.CSSProperties}
            >
              <div className={styles.head}>
                <button
                  type="button"
                  className={styles.name}
                  aria-pressed={track.id === selected}
                  onClick={() => {
                    onSelect(track.id);
                    audition(track.id, 2);
                  }}
                >
                  <i
                    className={styles.lamp}
                    // a new key restarts the blink on every hit, even on the same track
                    key={flash?.track === track.id ? flash.n : 'lamp'}
                    data-flash={flash?.track === track.id || undefined}
                  />
                  <VoiceIcon voice={track.voice} size={18} />
                  <span className={styles.label}>{track.name}</span>
                  <kbd className={styles.kbd} aria-hidden="true">
                    {row + 1}
                  </kbd>
                </button>
                <button
                  type="button"
                  className={styles.toggle}
                  data-kind="mute"
                  aria-pressed={track.mute}
                  aria-label={`Заглушить: ${track.name}`}
                  title="Заглушить"
                  onClick={() => change({ type: 'track', track: track.id, patch: { mute: !track.mute } })}
                >
                  M
                </button>
                <button
                  type="button"
                  className={styles.toggle}
                  data-kind="solo"
                  aria-pressed={track.solo}
                  aria-label={`Соло: ${track.name}`}
                  title={solo && !track.solo ? 'Соло: слушать только эту' : 'Соло'}
                  onClick={() => change({ type: 'solo', track: track.id })}
                >
                  S
                </button>
              </div>
              <div className={styles.steps} role="group" aria-label={track.name}>
                {BEATS.map((beat) => (
                  <div key={beat} className={styles.beat} data-odd={beat % 2 === 1 || undefined}>
                    {Array.from({ length: 4 }, (_, i) => {
                      const step = beat * 4 + i;
                      const vel = lane.vel[step];
                      const note = PITCHED.has(track.voice) && vel ? lane.note[step] : 0;
                      return (
                        <button
                          key={step}
                          type="button"
                          className={styles.pad}
                          data-track={track.id}
                          data-row={row}
                          data-step={step}
                          data-vel={vel || undefined}
                          data-now={step === now || undefined}
                          aria-pressed={vel > 0}
                          aria-label={`${track.name}, шаг ${step + 1}: ${describe(vel)}`}
                          tabIndex={focus.row === row && focus.col === step ? 0 : -1}
                          onFocus={() => setFocus({ row, col: step })}
                          onPointerDown={(e) => {
                            if (e.button !== 0) return;
                            e.preventDefault();
                            e.currentTarget.focus();
                            (e.currentTarget.closest(`.${styles.grid}`) as HTMLElement | null)?.setPointerCapture(
                              e.pointerId,
                            );
                            paint.current = vel ? 0 : e.shiftKey ? 2 : 1;
                            set(track.id, step, paint.current);
                          }}
                          onKeyDown={(e) => {
                            if (e.key !== 'Enter') return;
                            e.preventDefault();
                            set(track.id, step, vel ? 0 : e.shiftKey ? 2 : 1, 'key');
                            seal();
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            set(track.id, step, vel === 2 ? 1 : 2, 'key');
                            seal();
                          }}
                        >
                          {note !== 0 && <span className={styles.note}>{note > 0 ? `+${note}` : note}</span>}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
