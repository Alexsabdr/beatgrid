import { StepClock, type StepEvent } from '@/music/timing';
import type { Song } from '@/music/types';
import { Graph } from './graph';
import { playTrack, scheduleStep } from './schedule';
import { click } from './voices';

/** How far ahead hits are booked, and how often the timer wakes to book more. */
export const LOOKAHEAD = 0.12;
export const TICK_MS = 25;
/**
 * A hidden tab gets its timers slowed to about once a second. Booking a second and a half ahead then keeps
 * the beat going without gaps; edits are heard a little later, but nobody is editing a tab they cannot see.
 */
export const HIDDEN_LOOKAHEAD = 1.5;

export interface Timers {
  setInterval: (fn: () => void, ms: number) => number;
  clearInterval: (id: number) => void;
}

const browserTimers: Timers = {
  setInterval: (fn, ms) => window.setInterval(fn, ms),
  clearInterval: (id) => window.clearInterval(id),
};

/**
 * Plays the song. A timer, which may run late, only books sounds; the audio clock, which never does,
 * plays them. The screen asks `now()` each frame which step is sounding, so the light on the grid
 * follows what you hear, not what was booked a tenth of a second ago.
 */
export class Engine {
  private ctx: AudioContext | null = null;
  private graph: Graph | null = null;
  private clock: StepClock | null = null;
  private timer = 0;
  /** Booked but maybe not yet heard; drained by `now()`. */
  private booked: StepEvent[] = [];
  private current: StepEvent | null = null;
  private song: Song;
  playing = false;
  /** A click on every beat while playing; heard only here, never in the export. */
  metronome = false;

  setMetronome(on: boolean) {
    this.metronome = on;
  }
  private listeners = new Set<() => void>();

  /** Told when playback starts or stops, for the Play key's light. */
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  private notify() {
    this.listeners.forEach((l) => l());
  }

  constructor(
    song: Song,
    private readonly createContext: () => AudioContext = () => new AudioContext({ latencyHint: 'interactive' }),
    private readonly timers: Timers = browserTimers,
    private readonly hidden: () => boolean = () => document.hidden,
  ) {
    this.song = song;
  }

  /** Browsers only allow sound after a click: the context is made on first use, not on page load. */
  private ensure(): { ctx: AudioContext; graph: Graph } {
    if (!this.ctx || !this.graph) {
      this.ctx = this.createContext();
      this.graph = new Graph(this.ctx, this.song);
    }
    return { ctx: this.ctx, graph: this.graph };
  }

  get analyser(): AnalyserNode | null {
    return this.graph?.analyser ?? null;
  }

  /** The new song is heard from the next booked step; levels glide there at once. */
  setSong(song: Song) {
    this.song = song;
    this.graph?.apply(song);
  }

  /** `countIn` plays a bar of clicks first, so a recording does not start before the hands are ready. */
  async start({ countIn = false } = {}) {
    if (this.playing) return;
    const { ctx } = this.ensure();
    if (ctx.state !== 'running') await ctx.resume();
    this.playing = true;
    this.notify();
    // a little after now, so the first hit is not booked in the past and clipped
    let begin = ctx.currentTime + 0.06;
    if (countIn) {
      const beat = 60 / this.song.bpm;
      for (let i = 0; i < 4; i++) click(ctx, ctx.destination, begin + i * beat, i === 0);
      begin += 4 * beat;
    }
    this.clock = new StepClock(begin, () =>
      this.song.mode === 'chain' && this.song.chain.length ? this.song.chain : [this.song.current],
    );
    this.tick();
    this.timer = this.timers.setInterval(() => this.tick(), TICK_MS);
  }

  stop() {
    if (!this.playing) return;
    this.playing = false;
    this.notify();
    this.timers.clearInterval(this.timer);
    this.booked = [];
    this.current = null;
    // hits booked ahead would still sound after Stop: dip the master for a moment to cut them
    if (this.graph && this.ctx) {
      const g = this.graph.master.gain;
      const t = this.ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(0, t, 0.01);
      g.setTargetAtTime(this.song.master, t + LOOKAHEAD + 0.05, 0.01);
    }
  }

  toggle(): Promise<void> {
    if (!this.playing) return this.start();
    this.stop();
    return Promise.resolve();
  }

  private tick() {
    if (!this.ctx || !this.graph || !this.clock) return;
    const ahead = this.hidden() ? HIDDEN_LOOKAHEAD : LOOKAHEAD;
    const events = this.clock.advance(this.ctx.currentTime + ahead, this.song.bpm, this.song.swing);
    for (const event of events) {
      scheduleStep(this.graph, this.song, event);
      if (this.metronome && event.step % 4 === 0) click(this.ctx, this.ctx.destination, event.time, event.step === 0);
      this.booked.push(event);
    }
  }

  /** The step being heard right now, or null when stopped. */
  now(): StepEvent | null {
    if (!this.ctx || !this.playing) return null;
    const t = this.ctx.currentTime;
    while (this.booked.length && this.booked[0].time <= t) this.current = this.booked.shift()!;
    return this.current;
  }

  /**
   * Where a hit played by hand right now belongs: the step sounding, or the next one if that is nearer.
   * Recording snaps to it, so a slightly early tap lands on the beat it was meant for.
   */
  nearestStep(): StepEvent | null {
    if (!this.ctx || !this.playing) return null;
    const t = this.ctx.currentTime;
    const current = this.now();
    const next = this.booked[0];
    if (!current) return next ?? null;
    return next && next.time - t < t - current.time ? next : current;
  }

  /** A pad pressed by hand sounds at once, playing or not. */
  async audition(trackId: string, vel: 1 | 2 = 2, note = 0) {
    const { ctx, graph } = this.ensure();
    if (ctx.state !== 'running') await ctx.resume();
    playTrack(graph, this.song, trackId, ctx.currentTime + 0.005, vel, note);
  }

  async close() {
    this.stop();
    await this.ctx?.close();
    this.ctx = null;
    this.graph = null;
  }
}
