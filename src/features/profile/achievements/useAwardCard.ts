import { useEffect, useState, type RefObject } from 'react';

/** Which award shows its details, and on which side of the medal. */
export function useAwardCard(root: RefObject<HTMLElement | null>) {
  const [open, setOpen] = useState<{ key: string; side: string } | null>(null);
  const opened = open?.key;
  useEffect(() => {
    if (!opened) return;
    const outside = (e: PointerEvent) => {
      const cell = root.current?.querySelector('.award-cell:has(.award-card)');
      if (!cell?.contains(e.target as Node)) setOpen(null);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [opened, root]);
  // The card floats over the page, so pick the side where it has room.
  function toggle(key: string, button: HTMLElement) {
    if (opened === key) return setOpen(null);
    const area = root.current!.getBoundingClientRect();
    const box = button.getBoundingClientRect();
    const middle = box.left + box.width / 2;
    const x =
      middle - 148 < area.left
        ? 'start'
        : middle + 148 > area.right
          ? 'end'
          : 'center';
    const y =
      box.bottom + 220 > window.innerHeight && box.top > 300
        ? 'above'
        : 'below';
    setOpen({ key, side: x + ' ' + y });
  }
  return { open, toggle, close: () => setOpen(null) };
}
