'use client';
import { motionEnabled } from '@/components/ui/motionPreference';
import { useEffect, useRef, useState } from 'react';

// Only the foreground waits for the exit. Artwork and selection start immediately.
export function useHeroSlide(count: number) {
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(0);
  const latest = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    []
  );
  const selected = active < count ? active : 0;
  const index = visible < count ? visible : 0;
  function select(next: number) {
    if (next < 0 || next >= count) return;
    latest.current = next;
    setActive(next);
    if (next === index || !motionEnabled()) {
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = null;
      setVisible(next);
      return;
    }
    if (timer.current === null)
      timer.current = setTimeout(() => {
        timer.current = null;
        setVisible(latest.current);
      }, 150);
  }
  return { index, selected, select, leaving: index !== selected };
}
