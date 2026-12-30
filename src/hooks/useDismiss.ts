import { useEffect, useEffectEvent, type RefObject } from 'react';

/** Closes an open panel on Escape, or when the pointer or focus leaves it. */
export function useDismiss(
  open: boolean,
  root: RefObject<HTMLElement | null>,
  onDismiss: (byKeyboard: boolean) => void
) {
  const dismiss = useEffectEvent(onDismiss);
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!root.current?.contains(e.target as Node)) dismiss(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') dismiss(true);
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open, root]);
}
