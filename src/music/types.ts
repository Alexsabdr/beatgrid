/** The sounds the machine can make; each is synthesised, there are no samples. */
export type VoiceKind = 'kick' | 'snare' | 'clap' | 'hatClosed' | 'hatOpen' | 'tom' | 'rim' | 'bass';

/** Off, a normal hit, an accented one. Drum machines have always had just these. */
export type Velocity = 0 | 1 | 2;

export const STEPS = 16;
export const PATTERNS = 8;
export const PATTERN_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export interface Track {
  id: string;
  name: string;
  voice: VoiceKind;
  /** The pad colour when lit. */
  color: string;
  /** 0…1 */
  volume: number;
  /** -1 left … 1 right */
  pan: number;
  /** Semitones, -12…12 */
  tune: number;
  /** A multiplier on the voice's own length, 0.25…2 */
  decay: number;
  mute: boolean;
  solo: boolean;
}

/** One track's row in one pattern. `note` is in semitones and only matters for pitched voices. */
export interface Lane {
  vel: Velocity[];
  note: number[];
}

export interface Pattern {
  lanes: Record<string, Lane>;
}

export interface Song {
  version: 1;
  name: string;
  bpm: number;
  /** How late every second sixteenth comes, as a share of a step: 0 is straight, ~0.33 a triplet feel. */
  swing: number;
  master: number;
  tracks: Track[];
  patterns: Pattern[];
  /** The pattern being edited and, in pattern mode, played. */
  current: number;
  /** Patterns played one after another in song mode. */
  chain: number[];
  mode: 'pattern' | 'chain';
}

export const BPM_MIN = 60;
export const BPM_MAX = 200;
export const SWING_MAX = 0.6;
