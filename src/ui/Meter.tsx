import { useEffect, useRef } from 'react';

const LAMPS = 10;

/**
 * A column of lamps showing the master level: green, then amber, the top one red. Peaks fall back slowly,
 * as on a hardware meter, so short drum hits are still readable. Lamps are lit by setting a data attribute
 * straight on the elements each frame: no React render sixty times a second.
 */
export function Meter({ analyser, active }: { analyser: AnalyserNode | null; active: boolean }) {
  const column = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const lamps = column.current ? [...column.current.children] : [];
    const data = new Float32Array(analyser?.fftSize ?? 1024);
    let level = 0;
    let frame = 0;
    const draw = () => {
      let peak = 0;
      if (analyser) {
        analyser.getFloatTimeDomainData(data);
        for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
      }
      // decibels from -42 to 0 across the column
      const db = peak > 0 ? 20 * Math.log10(peak) : -100;
      const target = Math.max(0, Math.min(1, (db + 42) / 42));
      level = target > level ? target : level * 0.9;
      const lit = Math.round(level * LAMPS);
      lamps.forEach((lamp, i) => lamp.toggleAttribute('data-on', LAMPS - 1 - i < lit));
      if (active || level > 0.01) frame = requestAnimationFrame(draw);
      else lamps.forEach((lamp) => lamp.removeAttribute('data-on'));
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [analyser, active]);

  return (
    <span className="meter" ref={column} aria-hidden="true">
      {Array.from({ length: LAMPS }, (_, i) => (
        <i key={i} data-zone={i === 0 ? 'red' : i < 3 ? 'amber' : 'green'} />
      ))}
    </span>
  );
}
