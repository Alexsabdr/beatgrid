import { stepDuration, type StepEvent } from '@/music/timing';
import type { Song } from '@/music/types';
import type { Graph } from './graph';
import { VOICES } from './voices';

/** An accent is louder, not just different: two steps of loudness, as on the old machines. */
export const VELOCITY_GAIN = [0, 0.72, 1] as const;

/**
 * Books every hit of one step on the audio clock. Live playback and export both come through here, so what
 * you hear while editing is exactly what lands in the file.
 */
export function scheduleStep(graph: Graph, song: Song, event: StepEvent) {
  const pattern = song.patterns[event.pattern];
  if (!pattern) return;
  for (const track of song.tracks) {
    const lane = pattern.lanes[track.id];
    const vel = lane?.vel[event.step] ?? 0;
    if (!vel) continue;
    playTrack(graph, song, track.id, event.time, vel, lane.note[event.step] ?? 0);
  }
}

/** One hit of one track; also what a pad press plays straight away. */
export function playTrack(graph: Graph, song: Song, trackId: string, time: number, vel: 1 | 2, note = 0) {
  const track = song.tracks.find((t) => t.id === trackId);
  if (!track) return;
  if (track.voice === 'hatClosed' && graph.openHat && graph.openHat.end > time) {
    // the closed hat chokes the open one, like a foot closing the pedal
    const g = graph.openHat.gain.gain;
    g.cancelScheduledValues(time);
    g.setTargetAtTime(0.0001, time, 0.008);
    graph.openHat = null;
  }
  const sounding = VOICES[track.voice](graph.ctx, graph.input(track.id), {
    time,
    gain: VELOCITY_GAIN[vel],
    pitch: track.tune + note,
    decay: track.decay,
    length: stepDuration(song.bpm),
  });
  if (track.voice === 'hatOpen') graph.openHat = sounding;
}
