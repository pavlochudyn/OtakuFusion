import { useLayoutEffect, useRef } from 'react';

/** Animates the box when the height of its content changes. */
export function useSmoothHeight(animate: boolean) {
  const results = useRef<HTMLDivElement>(null);
  const height = useRef(0);
  useLayoutEffect(() => {
    const box = results.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) => {
      const next = entry.contentRect.height;
      const previous = height.current;
      height.current = next;
      if (animate && previous && previous !== next) {
        box.animate([{ height: previous + 'px' }, { height: next + 'px' }], {
          duration: 260,
          easing: 'ease-out',
        });
      }
    });
    const grid = box.firstElementChild;
    if (grid) observer.observe(grid);
    return () => observer.disconnect();
  }, [animate]);
  return results;
}
