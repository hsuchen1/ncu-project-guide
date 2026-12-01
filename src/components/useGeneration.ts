import { useEffect, useRef, useState } from 'react';

/** Pace local generation steps. A change of view or project discards pending work. */
export function useGeneration(scope: string | boolean) {
  const [status, setStatus] = useState('');
  const timer = useRef<number | null>(null);

  useEffect(() => {
    setStatus('');
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null;
    };
  }, [scope]);

  function start(steps: readonly string[], stepMs: number, complete: () => void) {
    if (timer.current !== null || !steps.length) return;
    function show(index: number) {
      setStatus(steps[index]);
      timer.current = window.setTimeout(() => {
        if (index + 1 < steps.length) {
          show(index + 1);
          return;
        }
        timer.current = null;
        setStatus('');
        complete();
      }, stepMs);
    }
    show(0);
  }

  return { status, start };
}
