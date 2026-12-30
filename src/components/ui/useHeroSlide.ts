'use client';
import { useState } from 'react';

// Artwork, title and pagination always belong to the same render.
export function useHeroSlide(count: number) {
  const [active, setActive] = useState(0);
  const index = active < count ? active : 0;
  function select(next: number) {
    if (next >= 0 && next < count) setActive(next);
  }
  return { index, select };
}
