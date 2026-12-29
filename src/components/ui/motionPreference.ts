'use client';
import { useSyncExternalStore } from 'react';
const key = 'way:hero-motion';
const change = 'way-motion-change';
const media = '(prefers-reduced-motion: reduce)';
export function motionEnabled() {
  const preference = document.documentElement.dataset.wayMotion;
  return preference ? preference === 'on' : !window.matchMedia(media).matches;
}
function subscribe(update: () => void) {
  const query = window.matchMedia(media);
  query.addEventListener('change', update);
  window.addEventListener(change, update);
  return () => {
    query.removeEventListener('change', update);
    window.removeEventListener(change, update);
  };
}
export function useMotionEnabled() {
  return useSyncExternalStore(subscribe, motionEnabled, () => false);
}
function apply(value: string | null) {
  if (value === 'on' || value === 'off')
    document.documentElement.dataset.wayMotion = value;
  else delete document.documentElement.dataset.wayMotion;
  window.dispatchEvent(new Event(change));
}
export function restoreMotion() {
  try {
    apply(localStorage.getItem(key));
  } catch {
    /* System preference remains active. */
  }
  function sync(event: StorageEvent) {
    if (event.key === key || event.key === null) apply(event.newValue);
  }
  window.addEventListener('storage', sync);
  return () => window.removeEventListener('storage', sync);
}
export function toggleMotion() {
  const next = motionEnabled() ? 'off' : 'on';
  apply(next);
  try {
    localStorage.setItem(key, next);
  } catch {
    /* Keep the selection for this page. */
  }
}
