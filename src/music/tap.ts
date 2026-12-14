import { BPM_MAX, BPM_MIN } from './types';

/**
 * Tap tempo: tap along with a song and the machine takes its speed. The median of the last few gaps,
 * not the mean, so one late tap does not drag the tempo; a pause of two seconds starts a fresh count.
 */
export class TapTempo {
  private taps: number[] = [];

  /** `time` in milliseconds; returns a tempo once there are enough taps to trust. */
  tap(time: number): number | null {
    const last = this.taps[this.taps.length - 1];
    if (last !== undefined && time - last > 2000) this.taps = [];
    this.taps = [...this.taps, time].slice(-6);
    if (this.taps.length < 3) return null;
    const gaps = this.taps
      .slice(1)
      .map((t, i) => t - this.taps[i])
      .sort((a, b) => a - b);
    const median = gaps[Math.floor(gaps.length / 2)];
    return Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(60000 / median)));
  }
}
