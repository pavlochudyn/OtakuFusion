'use client';
import { useSyncExternalStore } from 'react';

const KEY = 'otakufusion:russian-audio';

function subscribe(update: () => void) {
  window.addEventListener('storage', update);
  return () => window.removeEventListener('storage', update);
}

export function russianAudioEnabled() {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

/** Saved in this browser, like the theme. Tells the open pages about the change. */
export function setRussianAudio(enabled: boolean) {
  try {
    if (enabled) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, 'off');
  } catch {
    return;
  }
  window.dispatchEvent(new Event('storage'));
}

/** Whether the player may offer Russian audio. On unless the viewer turned it off. */
export function useRussianAudio() {
  return useSyncExternalStore(subscribe, russianAudioEnabled, () => true);
}
