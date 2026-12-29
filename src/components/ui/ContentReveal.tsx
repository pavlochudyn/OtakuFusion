'use client';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { observeReflow } from './observeReflow';
import './reveal.scss';

export function ContentReveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (
      root &&
      typeof ResizeObserver !== 'undefined' &&
      typeof root.animate === 'function' &&
      typeof window.matchMedia === 'function'
    )
      return observeReflow(root);
  }, []);
  return (
    <div ref={ref} className="way-route">
      {children}
    </div>
  );
}
