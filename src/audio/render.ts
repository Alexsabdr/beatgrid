import { StepClock, stepDuration } from '@/music/timing';
import { STEPS, type Song } from '@/music/types';
import { Graph } from './graph';
import { scheduleStep } from './schedule';
import { encodeWav, limitPeak, peak } from './wav';

export const SAMPLE_RATE = 44100;
/** Room for the last open hat and bass note to ring out after the final step. */
const TAIL = 1.2;

/** Bars the export covers: the chain once in chain mode, or the pattern `repeats` times. */
export function exportOrder(song: Song, repeats: number): number[] {
  if (song.mode === 'chain' && song.chain.length) return song.chain;
  return Array(repeats).fill(song.current);
}

export function renderLength(song: Song, bars: number) {
  return bars * STEPS * stepDuration(song.bpm) + TAIL;
}

/**
 * Plays the song into an offline context, which runs as fast as it can rather than in real time, through the
 * same mixer and the same scheduling as live playback, and returns a WAV file.
 */
export async function renderWav(
  song: Song,
  repeats = 4,
  createContext = (length: number) => new OfflineAudioContext(2, length, SAMPLE_RATE),
): Promise<{ blob: Blob; seconds: number; silent: boolean }> {
  const order = exportOrder(song, repeats);
  const seconds = renderLength(song, order.length);
  const ctx = createContext(Math.ceil(seconds * SAMPLE_RATE));
  const graph = new Graph(ctx, song);
  const clock = new StepClock(0, () => order);
  for (const event of clock.advance(order.length * STEPS * stepDuration(song.bpm) - 1e-6, song.bpm, song.swing))
    scheduleStep(graph, song, event);
  const buffer = await ctx.startRendering();
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c));
  limitPeak(channels);
  return {
    blob: new Blob([encodeWav(channels, buffer.sampleRate)], { type: 'audio/wav' }),
    seconds,
    silent: peak(channels) < 1e-4,
  };
}
