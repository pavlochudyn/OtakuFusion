'use client';
import { useSyncExternalStore } from 'react';
const media = '(prefers-reduced-motion: reduce)';
export function motionEnabled() {
  const preference = document.documentElement.dataset.wayMotion;
  return preference ? preference === 'on' : !window.matchMedia(media).matches;
}
export function subscribeMotion(update: () => void) {
  const query = window.matchMedia(media);
  query.addEventListener('change', update);
  return () => {
    query.removeEventListener('change', update);
  };
}
export function useMotionEnabled() {
  return useSyncExternalStore(subscribeMotion, motionEnabled, () => false);
}
