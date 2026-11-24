import { useEffect, useState } from 'react';

/** Fast eased integer counter from → to while `active`. */
export function useCountUp(
  from: number,
  to: number,
  active: boolean,
  durationMs = 700,
): number {
  const [value, setValue] = useState(active ? from : to);

  useEffect(() => {
    if (!active) {
      setValue(to);
      return;
    }

    const startValue = from;
    const endValue = to;
    setValue(startValue);

    if (startValue === endValue) return;

    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - (1 - t) ** 3;
      setValue(Math.round(startValue + (endValue - startValue) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [from, to, active, durationMs]);

  return value;
}
