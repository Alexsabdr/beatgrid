/**
 * A seven-segment LED readout, drawn segment by segment. Unlit segments stay faintly visible, as they do
 * behind real smoked glass; that ghosting is most of what makes it read as a display and not as a font.
 *
 *   aaa
 *  f   b
 *   ggg
 *  e   c
 *   ddd
 */
const MAP: Record<string, string> = {
  '0': 'abcdef',
  '1': 'bc',
  '2': 'abged',
  '3': 'abgcd',
  '4': 'fgbc',
  '5': 'afgcd',
  '6': 'afgedc',
  '7': 'abc',
  '8': 'abcdefg',
  '9': 'abcdfg',
  '-': 'g',
  ' ': '',
  A: 'abcefg',
  B: 'fgcde',
  C: 'afed',
  D: 'bcdeg',
  E: 'afged',
  F: 'afge',
  G: 'afedc',
  H: 'fbgec',
};

const T = 1.1;

function horizontal(y: number) {
  const [x1, x2] = [1.3, 8.7];
  return `${x1},${y} ${x1 + T},${y - T} ${x2 - T},${y - T} ${x2},${y} ${x2 - T},${y + T} ${x1 + T},${y + T}`;
}

function vertical(x: number, y1: number, y2: number) {
  return `${x},${y1} ${x + T},${y1 + T} ${x + T},${y2 - T} ${x},${y2} ${x - T},${y2 - T} ${x - T},${y1 + T}`;
}

const SEGMENTS: Record<string, string> = {
  a: horizontal(1),
  g: horizontal(9),
  d: horizontal(17),
  f: vertical(1, 1.3, 8.7),
  b: vertical(9, 1.3, 8.7),
  e: vertical(1, 9.3, 16.7),
  c: vertical(9, 9.3, 16.7),
};

function Digit({ char, height }: { char: string; height: number }) {
  const lit = MAP[char.toUpperCase()] ?? '';
  return (
    <svg viewBox="-1.5 -0.5 13 19" height={height} width={(height * 13) / 19} aria-hidden="true">
      <g transform="skewX(-7) translate(1.6 0)">
        {Object.entries(SEGMENTS).map(([name, points]) => (
          <polygon key={name} points={points} className={lit.includes(name) ? 'seg-on' : 'seg-off'} />
        ))}
      </g>
    </svg>
  );
}

export function Segments({ text, height = 30, label }: { text: string; height?: number; label?: string }) {
  return (
    <span className="segments" role={label ? 'img' : undefined} aria-label={label}>
      {[...text].map((char, i) => (
        <Digit key={i} char={char} height={height} />
      ))}
    </span>
  );
}
