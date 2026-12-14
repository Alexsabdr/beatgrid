import { STEPS, type Lane, type VoiceKind, type Velocity } from './types';

/** A small seeded generator (mulberry32): the same seed gives the same groove, so tests can rely on it. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * How likely each voice is to hit on each step. Pure dice would give noise; these weights carry the
 * habits of dance music: the kick leans on the beats, the snare on two and four, hats run through.
 */
const WEIGHTS: Record<VoiceKind, number[]> = {
  kick: [0.95, 0, 0.1, 0.15, 0.5, 0, 0.15, 0.1, 0.7, 0, 0.35, 0.1, 0.4, 0, 0.2, 0.15],
  snare: [0, 0, 0, 0, 0.95, 0, 0, 0.08, 0, 0.05, 0, 0, 0.95, 0, 0.1, 0.2],
  clap: [0, 0, 0, 0, 0.4, 0, 0, 0, 0, 0, 0, 0, 0.4, 0, 0, 0.1],
  hatClosed: [0.8, 0.25, 0.8, 0.3, 0.8, 0.25, 0.8, 0.35, 0.8, 0.25, 0.8, 0.3, 0.8, 0.25, 0.8, 0.4],
  hatOpen: [0, 0, 0.45, 0, 0, 0, 0.3, 0, 0, 0, 0.45, 0, 0, 0, 0.3, 0],
  tom: [0, 0, 0, 0.1, 0, 0, 0, 0.1, 0, 0, 0, 0.15, 0, 0.2, 0.25, 0.25],
  rim: [0, 0.1, 0, 0.25, 0, 0.1, 0.2, 0, 0, 0.15, 0, 0.25, 0, 0.1, 0.2, 0],
  bass: [0.7, 0, 0.2, 0.3, 0.1, 0, 0.4, 0.2, 0.6, 0, 0.25, 0.3, 0.1, 0.2, 0.35, 0.2],
};

/** Notes of a minor pentatonic: random bass lines that never sound wrong. */
const SCALE = [0, 3, 5, 7, 10, 12];

/** A fresh lane for a voice. `density` 0…1 scales how busy it is around the voice's habit. */
export function randomLane(voice: VoiceKind, random: () => number, density = 0.5): Lane {
  const k = 0.4 + density * 1.2;
  const vel: Velocity[] = WEIGHTS[voice].map((w) => {
    if (random() >= w * k) return 0;
    return random() < 0.2 ? 2 : 1;
  });
  const note = Array.from({ length: STEPS }, () => (voice === 'bass' ? SCALE[Math.floor(random() * SCALE.length)] : 0));
  return { vel, note };
}
