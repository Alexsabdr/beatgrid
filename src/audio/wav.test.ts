import { describe, expect, it } from 'vitest';
import { encodeWav, limitPeak, peak } from './wav';

const ascii = (view: DataView, at: number, n: number) =>
  String.fromCharCode(...Array.from({ length: n }, (_, i) => view.getUint8(at + i)));

describe('encodeWav', () => {
  it('writes a stereo 16-bit header that players understand', () => {
    const view = new DataView(encodeWav([new Float32Array(10), new Float32Array(10)], 44100));
    expect(ascii(view, 0, 4)).toBe('RIFF');
    expect(ascii(view, 8, 8)).toBe('WAVEfmt ');
    expect(view.getUint16(22, true)).toBe(2);
    expect(view.getUint32(24, true)).toBe(44100);
    expect(view.getUint32(28, true)).toBe(44100 * 4);
    expect(ascii(view, 36, 4)).toBe('data');
    expect(view.getUint32(40, true)).toBe(40);
    expect(view.byteLength).toBe(84);
  });

  it('interleaves channels and clips overshoots', () => {
    const view = new DataView(encodeWav([Float32Array.of(1, 2), Float32Array.of(-1, -0.5)], 8000));
    expect([0, 1, 2, 3].map((i) => view.getInt16(44 + i * 2, true))).toEqual([32767, -32768, 32767, -16384]);
  });

  it('finds the loudest sample in any channel', () => {
    expect(peak([Float32Array.of(0.1, -0.7), Float32Array.of(0.3)])).toBeCloseTo(0.7);
  });

  it('turns an overshooting render down and leaves a quiet one alone', () => {
    const loud = [Float32Array.of(0.5, -1.96)];
    expect(limitPeak(loud)).toBeCloseTo(0.5);
    expect(peak(loud)).toBeCloseTo(0.98);
    const quiet = [Float32Array.of(0.2, -0.4)];
    expect(limitPeak(quiet)).toBe(1);
    expect(quiet[0][1]).toBeCloseTo(-0.4);
  });
});
