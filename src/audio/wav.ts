/**
 * 16-bit PCM WAV: a 44-byte header and the samples, left and right interleaved. Every program opens it,
 * which is the whole point of an export.
 */
export function encodeWav(channels: Float32Array[], sampleRate: number): ArrayBuffer {
  const count = channels.length;
  const length = channels[0]?.length ?? 0;
  const bytes = length * count * 2;
  const view = new DataView(new ArrayBuffer(44 + bytes));
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));

  text(0, 'RIFF');
  view.setUint32(4, 36 + bytes, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true); // size of the format block
  view.setUint16(20, 1, true); // plain PCM
  view.setUint16(22, count, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * count * 2, true); // bytes per second
  view.setUint16(32, count * 2, true); // bytes per frame
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, bytes, true);

  let at = 44;
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < count; c++) {
      // clip rather than wrap: an overshoot becomes a flat top, not a loud crack
      const v = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(at, v < 0 ? v * 0x8000 : v * 0x7fff, true);
      at += 2;
    }
  }
  return view.buffer;
}

/** The loudest sample, for normalising and for the "is it silent?" check. */
export function peak(channels: Float32Array[]): number {
  let max = 0;
  for (const data of channels) for (let i = 0; i < data.length; i++) max = Math.max(max, Math.abs(data[i]));
  return max;
}

/**
 * Brings an overshooting render back under full scale, so the file never clips; quieter renders are left
 * as they are, at the level that was heard.
 */
export function limitPeak(channels: Float32Array[], ceiling = 0.98): number {
  const top = peak(channels);
  if (top <= ceiling) return 1;
  const k = ceiling / top;
  for (const data of channels) for (let i = 0; i < data.length; i++) data[i] *= k;
  return k;
}
