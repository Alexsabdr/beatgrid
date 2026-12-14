import { STEPS } from './types';

/** A sixteenth note at this tempo, in seconds. */
export const stepDuration = (bpm: number) => 60 / bpm / 4;

/** Swing pushes every second sixteenth late; the first of each pair stays on the grid. */
export const swingOffset = (step: number, swing: number, duration: number) => (step % 2 === 1 ? swing * duration : 0);

export interface StepEvent {
  /** 0…15 within the pattern */
  step: number;
  /** Which pattern this step belongs to. */
  pattern: number;
  /** On the audio clock, swing included. */
  time: number;
  /** Bars since Play, counted from 0. */
  bar: number;
}

/**
 * Hands out steps ahead of time. Browser timers drift by tens of milliseconds, which you can hear; the
 * audio clock does not. So a timer wakes up often and asks for every step that falls inside the next short
 * window, and each sound is booked on the audio clock at its exact time.
 */
export class StepClock {
  private step = 0;
  /** Where the next step sits on the unswung grid. */
  private gridTime: number;
  private bar = 0;
  /** The pattern of the bar in progress: fixed at its first step, so a switch waits for the bar to end. */
  private pattern: number | null = null;

  /** `order` is read at the start of every bar, so switching patterns or editing the chain waits for the next one. */
  constructor(
    start: number,
    private readonly order: () => number[],
  ) {
    this.gridTime = start;
  }

  /** Which bar of the order is playing, counted from the start. */
  get position() {
    return this.bar;
  }

  /** Every step whose time falls before `until`. Tempo and swing may change between calls. */
  advance(until: number, bpm: number, swing: number): StepEvent[] {
    const events: StepEvent[] = [];
    const duration = stepDuration(bpm);
    while (this.gridTime + swingOffset(this.step, swing, duration) < until) {
      if (this.step === 0 || this.pattern === null) {
        const order = this.order();
        this.pattern = order[this.bar % order.length] ?? 0;
      }
      const pattern = this.pattern;
      events.push({
        step: this.step,
        pattern,
        bar: this.bar,
        time: this.gridTime + swingOffset(this.step, swing, duration),
      });
      this.gridTime += duration;
      this.step++;
      if (this.step >= STEPS) {
        this.step = 0;
        this.bar++;
      }
    }
    return events;
  }
}
