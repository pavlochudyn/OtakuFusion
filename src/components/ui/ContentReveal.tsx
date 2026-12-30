'use client';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { observeReflow } from './observeReflow';
import { revealOnScroll } from './revealOnScroll';
import './reveal.scss';

export function ContentReveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (
      root &&
      typeof ResizeObserver !== 'undefined' &&
      typeof IntersectionObserver !== 'undefined' &&
      typeof root.animate === 'function' &&
      typeof window.matchMedia === 'function'
    ) {
      const stops = [observeReflow(root), revealOnScroll(root)];
      return () => stops.forEach((stop) => stop());
    }
  }, []);
  return (
    <div ref={ref} className="way-route">
      {children}
    </div>
  );
}
