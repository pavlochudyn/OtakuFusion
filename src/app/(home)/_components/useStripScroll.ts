import { useEffect, useRef, useState } from 'react';
import { motionEnabled } from '@/components/ui/motionPreference';

/** Arrow buttons for a horizontal strip. Watches both ends of it. */
export function useStripScroll(items: unknown) {
  const row = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState([true, false]);
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    function sync() {
      if (el)
        setEdges([
          el.scrollLeft < 2,
          el.scrollLeft + el.clientWidth >= el.scrollWidth - 2,
        ]);
    }
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    el.addEventListener('scroll', sync);
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', sync);
    };
  }, [items]);
  function move(dir: number) {
    const el = row.current;
    if (el)
      el.scrollBy({
        left: dir * el.clientWidth,
        behavior: !motionEnabled() ? 'instant' : 'smooth',
      });
  }
  return { row, atStart: edges[0], atEnd: edges[1], move };
}
