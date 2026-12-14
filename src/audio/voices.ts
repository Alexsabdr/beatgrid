import type { VoiceKind } from '@/music/types';

/** What one hit needs to know. Every voice is built from oscillators, noise and filters, there are no samples. */
export interface Hit {
  time: number;
  /** Loudness of this hit, 0…1 */
  gain: number;
  /** Semitones from the voice's own pitch: the track's tuning plus the step's note. */
  pitch: number;
  /** A multiplier on how long the voice rings. */
  decay: number;
  /** For the bass: how long the note is held, in seconds. */
  length: number;
}

/** A started voice; `gain` is exposed so an open hat can be choked by a closed one. */
export interface Sounding {
  gain: GainNode;
  end: number;
}

const ratio = (semitones: number) => Math.pow(2, semitones / 12);

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

/** One second of white noise per context, shared by every hit: hats and snares only differ by filter. */
function noise(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // a fixed seed keeps renders identical from one export to the next
    let seed = 22222;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 16807) % 2147483647;
      data[i] = (seed / 2147483647) * 2 - 1;
    }
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

/** A gain that jumps to `peak` and dies away exponentially; ramps to exact zero are not allowed, hence 0.0001. */
function envelope(ctx: BaseAudioContext, out: AudioNode, time: number, peak: number, length: number, attack = 0.002) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, time);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), time + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, time + attack + length);
  g.connect(out);
  return g;
}

function noiseSource(ctx: BaseAudioContext, time: number, end: number) {
  const src = ctx.createBufferSource();
  src.buffer = noise(ctx);
  src.loop = true;
  // start somewhere different each hit, so a roll of hats is not one sound repeated
  src.start(time, (time * 7.31) % 0.9);
  src.stop(end);
  return src;
}

function filter(ctx: BaseAudioContext, type: BiquadFilterType, frequency: number, q = 0.7) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = frequency;
  f.Q.value = q;
  return f;
}

function tone(ctx: BaseAudioContext, type: OscillatorType, time: number, end: number) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.start(time);
  osc.stop(end);
  return osc;
}

type Voice = (ctx: BaseAudioContext, out: AudioNode, hit: Hit) => Sounding;

/** A sine that drops fast from a click to a low thump: the pitch sweep is what makes it a kick and not a tone. */
const kick: Voice = (ctx, out, { time, gain, pitch, decay }) => {
  const length = 0.42 * decay;
  const env = envelope(ctx, out, time, gain, length);
  const body = tone(ctx, 'sine', time, time + length + 0.05);
  const f = ratio(pitch);
  body.frequency.setValueAtTime(160 * f, time);
  body.frequency.exponentialRampToValueAtTime(48 * f, time + 0.09);
  body.frequency.exponentialRampToValueAtTime(40 * f, time + length);
  body.connect(env);
  // a few milliseconds of filtered noise on top, so it cuts through on small speakers
  const click = envelope(ctx, out, time, gain * 0.25, 0.012, 0.0005);
  const hp = filter(ctx, 'highpass', 3000);
  noiseSource(ctx, time, time + 0.03).connect(hp);
  hp.connect(click);
  return { gain: env, end: time + length };
};

/** A short tuned body under a burst of brightened noise: the snares rattling. */
const snare: Voice = (ctx, out, { time, gain, pitch, decay }) => {
  const length = 0.2 * decay;
  const bodyEnv = envelope(ctx, out, time, gain * 0.7, 0.09);
  const body = tone(ctx, 'triangle', time, time + 0.15);
  body.frequency.setValueAtTime(240 * ratio(pitch), time);
  body.frequency.exponentialRampToValueAtTime(170 * ratio(pitch), time + 0.06);
  body.connect(bodyEnv);
  const env = envelope(ctx, out, time, gain * 0.8, length);
  const hp = filter(ctx, 'highpass', 1400 * ratio(pitch));
  noiseSource(ctx, time, time + length + 0.05).connect(hp);
  hp.connect(env);
  return { gain: env, end: time + length };
};

/** Several hands that never clap at quite the same moment: three quick bursts and a short room tail. */
const clap: Voice = (ctx, out, { time, gain, pitch, decay }) => {
  const bp = filter(ctx, 'bandpass', 1150 * ratio(pitch), 1.4);
  bp.connect(out);
  const tail = 0.18 * decay;
  const end = time + 0.025 + tail;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  for (const offset of [0, 0.011, 0.023]) {
    env.gain.setValueAtTime(gain, time + offset);
    env.gain.exponentialRampToValueAtTime(gain * 0.1, time + offset + 0.009);
  }
  env.gain.setValueAtTime(gain * 0.6, time + 0.025);
  env.gain.exponentialRampToValueAtTime(0.0001, end);
  env.connect(bp);
  noiseSource(ctx, time, end + 0.02).connect(env);
  return { gain: env, end };
};

/**
 * Metal from square waves: six of them at unrelated frequencies make a clangy, inharmonic cloud, which a
 * high-pass then thins out to a hat. Closed and open differ only in how long they ring.
 */
const METAL = [1, 1.342, 1.2312, 1.6532, 1.9523, 2.1523];

function hat(open: boolean): Voice {
  return (ctx, out, { time, gain, pitch, decay }) => {
    const length = (open ? 0.42 : 0.055) * decay;
    const env = envelope(ctx, out, time, gain * 0.55, length, 0.001);
    const hp = filter(ctx, 'highpass', 7200);
    const bp = filter(ctx, 'bandpass', 10000, 0.6);
    bp.connect(hp);
    hp.connect(env);
    const base = 310 * ratio(pitch);
    for (const r of METAL) {
      const osc = tone(ctx, 'square', time, time + length + 0.05);
      osc.frequency.value = base * r;
      osc.connect(bp);
    }
    return { gain: env, end: time + length };
  };
}

const tom: Voice = (ctx, out, { time, gain, pitch, decay }) => {
  const length = 0.34 * decay;
  const env = envelope(ctx, out, time, gain * 0.9, length);
  const osc = tone(ctx, 'sine', time, time + length + 0.05);
  const f = 150 * ratio(pitch);
  osc.frequency.setValueAtTime(f, time);
  osc.frequency.exponentialRampToValueAtTime(f * 0.62, time + length);
  osc.connect(env);
  return { gain: env, end: time + length };
};

/** Two tones a strange interval apart, over in a blink: the stick hitting the rim. */
const rim: Voice = (ctx, out, { time, gain, pitch, decay }) => {
  const length = 0.035 * decay;
  const env = envelope(ctx, out, time, gain * 0.7, length, 0.0005);
  const bp = filter(ctx, 'bandpass', 1900 * ratio(pitch), 3);
  bp.connect(env);
  for (const f of [470, 1720]) {
    const osc = tone(ctx, 'triangle', time, time + length + 0.02);
    osc.frequency.value = f * ratio(pitch);
    osc.connect(bp);
  }
  return { gain: env, end: time + length };
};

/** A saw through a low-pass that opens on each note and closes again: a short, squelchy bass. */
const bass: Voice = (ctx, out, { time, gain, pitch, decay, length }) => {
  const hold = Math.max(0.06, length * 0.9 * decay);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.exponentialRampToValueAtTime(gain * 0.55, time + 0.004);
  env.gain.setValueAtTime(gain * 0.55, time + hold);
  env.gain.exponentialRampToValueAtTime(0.0001, time + hold + 0.05);
  env.connect(out);
  const lp = filter(ctx, 'lowpass', 300, 7);
  lp.frequency.setValueAtTime(220, time);
  lp.frequency.exponentialRampToValueAtTime(900 + gain * 1400, time + 0.01);
  lp.frequency.exponentialRampToValueAtTime(240, time + hold);
  lp.connect(env);
  const osc = tone(ctx, 'sawtooth', time, time + hold + 0.08);
  osc.frequency.value = 55 * ratio(pitch);
  osc.connect(lp);
  return { gain: env, end: time + hold + 0.05 };
};

/** Exponential ramps throw on zero, so a silent hit is just very quiet instead. */
const safe =
  (voice: Voice): Voice =>
  (ctx, out, hit) =>
    voice(ctx, out, { ...hit, gain: Math.max(hit.gain, 0.001) });

export const VOICES: Record<VoiceKind, Voice> = {
  kick: safe(kick),
  snare: safe(snare),
  clap: safe(clap),
  hatClosed: safe(hat(false)),
  hatOpen: safe(hat(true)),
  tom: safe(tom),
  rim: safe(rim),
  bass: safe(bass),
};

/** The metronome's tick: a short sine blip, higher on the first beat of the bar. Never exported. */
export function click(ctx: BaseAudioContext, out: AudioNode, time: number, downbeat: boolean) {
  const env = envelope(ctx, out, time, downbeat ? 0.5 : 0.3, 0.03, 0.001);
  const osc = tone(ctx, 'sine', time, time + 0.06);
  osc.frequency.value = downbeat ? 1760 : 1320;
  osc.connect(env);
}
