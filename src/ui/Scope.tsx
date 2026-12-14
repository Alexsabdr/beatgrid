import { useEffect, useRef } from 'react';

/**
 * The display's oscilloscope: the master output's waveform, drawn every frame while there is something
 * to draw. With nothing playing it rests as a flat line and stops asking for frames.
 */
export function Scope({ analyser, active }: { analyser: AnalyserNode | null; active: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const data = new Float32Array(analyser?.fftSize ?? 1024);
    let frame = 0;
    let quietFrames = 0;
    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (el.width !== w * dpr) {
        el.width = w * dpr;
        el.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (analyser) analyser.getFloatTimeDomainData(data);
      else data.fill(0);
      // start where the wave crosses zero going up, so a steady tone stands still instead of crawling
      let from = 0;
      for (let i = 1; i < data.length / 2; i++)
        if (data[i - 1] < 0 && data[i] >= 0) {
          from = i;
          break;
        }
      const span = Math.min(data.length - from, 768);
      const style = getComputedStyle(el);
      ctx.strokeStyle = style.getPropertyValue('--lcd-ink') || '#8cffcb';
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 6;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      let loud = 0;
      for (let i = 0; i < span; i++) {
        const v = data[from + i];
        loud = Math.max(loud, Math.abs(v));
        const x = (i / (span - 1)) * w;
        const y = h / 2 - v * (h / 2) * 0.9;
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
      quietFrames = loud < 0.001 ? quietFrames + 1 : 0;
      if (active || quietFrames < 30) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [analyser, active]);

  return <canvas ref={canvas} className="scope" aria-hidden="true" />;
}
