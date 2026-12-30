'use client';
import { useEffect, useRef } from 'react';

/** Asks for more cards shortly before the end of the list is visible. */
export function MoreCards({ more }: { more: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) more();
      },
      { rootMargin: '900px' }
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [more]);
  return <div ref={ref} aria-hidden="true" />;
}
