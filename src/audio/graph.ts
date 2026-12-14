import type { Song, Track } from '@/music/types';
import { audible } from '@/music/edit';

/** One mixer strip: a fader and a pan knob between the voices and the master bus. */
interface Strip {
  input: GainNode;
  pan: StereoPannerNode;
}

/**
 * The mixer, shared by live playback and the offline export so both sound the same:
 * voices → strip (gain, pan) → master gain → compressor → analyser → speakers.
 */
export class Graph {
  readonly master: GainNode;
  readonly analyser: AnalyserNode;
  private strips = new Map<string, Strip>();
  /** The open hat that is still ringing, so a closed one can cut it off as on a real kit. */
  openHat: { gain: GainNode; end: number } | null = null;

  constructor(
    readonly ctx: BaseAudioContext,
    song: Song,
  ) {
    this.master = ctx.createGain();
    const glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -10;
    glue.ratio.value = 4;
    glue.attack.value = 0.003;
    glue.release.value = 0.12;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.master.connect(glue);
    glue.connect(this.analyser);
    this.analyser.connect(ctx.destination);
    this.apply(song, true);
  }

  input(track: string): AudioNode {
    return this.strip(track).input;
  }

  private strip(track: string): Strip {
    let strip = this.strips.get(track);
    if (!strip) {
      const input = this.ctx.createGain();
      const pan = this.ctx.createStereoPanner();
      input.connect(pan);
      pan.connect(this.master);
      strip = { input, pan };
      this.strips.set(track, strip);
    }
    return strip;
  }

  /** Follows the song's levels; glides over a few milliseconds so a moving fader does not click. */
  apply(song: Song, now = false) {
    const t = this.ctx.currentTime;
    const set = (param: AudioParam, value: number) =>
      now ? param.setValueAtTime(value, t) : param.setTargetAtTime(value, t, 0.015);
    set(this.master.gain, song.master);
    for (const track of song.tracks) {
      const strip = this.strip(track.id);
      set(strip.input.gain, level(song, track));
      set(strip.pan.pan, track.pan);
    }
  }
}

/** Faders feel right on a curve: the top half of the travel is where the fine control is needed. */
export const level = (song: Song, track: Track) => (audible(song, track) ? track.volume * track.volume : 0);
