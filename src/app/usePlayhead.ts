import { useMemo, useSyncExternalStore } from 'react';
import type { Engine } from '@/audio/engine';
import type { StepEvent } from '@/music/timing';

/**
 * The step being heard, for the screen. A frame loop asks the engine and tells React only when the step
 * changes: sixteen renders a bar, not sixty a second. The loop runs only while something listens.
 */
export function usePlayhead(engine: Engine): StepEvent | null {
  const store = useMemo(() => {
    let latest: StepEvent | null = null;
    return {
      subscribe(notify: () => void) {
        let frame = requestAnimationFrame(function loop() {
          const now = engine.now();
          if (now !== latest) {
            latest = now;
            notify();
          }
          frame = requestAnimationFrame(loop);
        });
        return () => cancelAnimationFrame(frame);
      },
      get: () => latest,
    };
  }, [engine]);
  return useSyncExternalStore(store.subscribe, store.get);
}
