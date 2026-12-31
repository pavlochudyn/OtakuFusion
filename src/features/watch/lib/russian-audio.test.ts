// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { russianAudioEnabled, setRussianAudio } from './russian-audio';

afterEach(() => localStorage.clear());

it('is on until the viewer turns it off, and tells open pages', () => {
  const changed = vi.fn();
  window.addEventListener('storage', changed);
  expect(russianAudioEnabled()).toBe(true);
  setRussianAudio(false);
  expect(russianAudioEnabled()).toBe(false);
  setRussianAudio(true);
  expect(russianAudioEnabled()).toBe(true);
  expect(changed).toHaveBeenCalledTimes(2);
  window.removeEventListener('storage', changed);
});
