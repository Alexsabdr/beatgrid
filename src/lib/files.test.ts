import { describe, expect, it } from 'vitest';
import { fileName } from './files';

describe('fileName', () => {
  it('keeps the name readable and safe for any disk', () => {
    expect(fileName('Хаус 124', 'wav')).toBe('Хаус 124.wav');
    expect(fileName('a/b:c*?"<>|d', 'wav')).toBe('a b c d.wav');
    expect(fileName('   ', 'wav')).toBe('beat.wav');
  });
});
