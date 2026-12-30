import { useEffect, useState } from 'react';

/** True once `active` has lasted for `delay` ms, so quick loads show no placeholder. */
export function useDelayedFlag(active: boolean, delay: number) {
  const [late, setLate] = useState(false);
  if (!active && late) setLate(false);
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setLate(true), delay);
    return () => clearTimeout(timer);
  }, [active, delay]);
  return active && late;
}
