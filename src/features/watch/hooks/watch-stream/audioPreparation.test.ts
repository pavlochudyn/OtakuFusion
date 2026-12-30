import { afterEach, expect, it, vi } from 'vitest';
import type { WatchResolveResponse } from '../../lib/resolve-watch-stream';
import { createAudioPreparation } from './audioPreparation';
const params = {
  episode: 1,
  lang: 'sub',
  playbackAudio: 'uk',
  episodeEpToken: 'a',
} as const;
const result = { stream: { url: 'test' } } as WatchResolveResponse;
afterEach(() => {
  vi.useRealTimers();
});
it('shares an in-flight lookup with a click and consumes it once', async () => {
  const load = vi.fn(async () => result);
  const prep = createAudioPreparation(load);
  prep.prepare(params);
  prep.prepare({ ...params });
  const signal = new AbortController().signal;
  expect(await prep.resolve(params, signal)).toBe(result);
  expect(load).toHaveBeenCalledTimes(1);
  await prep.resolve(params, signal);
  expect(load).toHaveBeenCalledTimes(2);
});
it('aborts replaced or expired choices', async () => {
  vi.useFakeTimers();
  const load = vi.fn(async (_params: unknown, _signal?: AbortSignal) => result);
  const prep = createAudioPreparation(load);
  prep.prepare(params);
  const other = { ...params, episodeEpToken: 'b' };
  prep.prepare(other);
  expect(load.mock.calls[0][1]?.aborted).toBe(true);
  await vi.advanceTimersByTimeAsync(30001);
  await prep.resolve(other, new AbortController().signal);
  expect(load).toHaveBeenCalledTimes(3);
});
it('retries failed preparation on selection', async () => {
  const load = vi
    .fn(async () => result)
    .mockRejectedValueOnce(new Error('offline'));
  const prep = createAudioPreparation(load);
  prep.prepare(params);
  expect(await prep.resolve(params, new AbortController().signal)).toBe(result);
  expect(load).toHaveBeenCalledTimes(2);
});
it('does not deliver results after navigation', async () => {
  const prep = createAudioPreparation(async () => result);
  prep.prepare(params);
  const controller = new AbortController();
  const pending = prep.resolve(params, controller.signal);
  controller.abort();
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
});

it('retains the next episode across the audio preview lifetime and rejects mismatched teams', async () => {
  vi.useFakeTimers();
  const load = vi.fn(async () => result);
  const next = createAudioPreparation(load, 120000);
  const episode = { ...params, episode: 2, episodeEpToken: 'second' };
  next.prepare(episode);
  await vi.advanceTimersByTimeAsync(90000);
  expect(next.matches(params)).toBe(false);
  expect(next.matches({ ...episode, episodeEpToken: 'another-team' })).toBe(
    false
  );
  expect(next.matches(episode)).toBe(true);
  await next.resolve(episode, new AbortController().signal);
  expect(load).toHaveBeenCalledTimes(1);
  expect(next.matches(episode)).toBe(false);
});

it('bounds concurrent checks and stops queued work when the menu closes', async () => {
  const load = vi.fn(async () => result);
  const menu = createAudioPreparation(load, 60000, 16);
  const choices = Array.from({ length: 7 }, (_, i) => ({
    ...params,
    episodeEpToken: String(i),
  }));
  const batch = menu.prepareBatch(choices);
  expect(load).toHaveBeenCalledTimes(3);
  expect(menu.state(choices[0])).toBe('pending');
  menu.stopBatch();
  await batch;
  expect(load).toHaveBeenCalledTimes(3);
  expect(menu.state(choices[0])).toBe('ready');
  expect(await menu.resolve(choices[0], new AbortController().signal)).toBe(
    result
  );
  expect(load).toHaveBeenCalledTimes(3);
  menu.clear();
});

it('keeps failed checks visible and prevents repeated hover lookups until expiry', async () => {
  vi.useFakeTimers();
  const load = vi.fn().mockRejectedValue(new Error('offline'));
  const prep = createAudioPreparation(load, 60000);
  await prep.prepare(params);
  expect(prep.state(params)).toBe('failed');
  await prep.prepare(params);
  expect(load).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(60001);
  expect(prep.state(params)).toBeUndefined();
  prep.clear();
});

it('retains episode verdicts across URL expiry and selecting another track', async () => {
  vi.useFakeTimers();
  const load = vi.fn(async () => result);
  const menu = createAudioPreparation(load, 60000, 16);
  const other = { ...params, episodeEpToken: 'second' };
  await menu.prepareBatch([params, other]);
  await menu.resolve(params, new AbortController().signal);
  await vi.advanceTimersByTimeAsync(61000);
  await menu.prepareBatch([params, other]);
  expect(menu.state(params)).toBe('ready');
  expect(menu.state(other)).toBe('ready');
  expect(menu.matches(other)).toBe(false);
  expect(load).toHaveBeenCalledTimes(2);
  menu.clear();
  expect(menu.state(params)).toBeUndefined();
});
it('shares the concurrency limit between rerenders and excludes fallback streams', async () => {
  let running = 0,
    peak = 0;
  const load = vi.fn(async () => {
    peak = Math.max(peak, ++running);
    await Promise.resolve();
    running--;
    return {
      ...result,
      fallback: { applied: true, from: null, to: null, reason: null },
    };
  });
  const menu = createAudioPreparation(load, 60000, 16);
  const choices = Array.from({ length: 9 }, (_, i) => ({
    ...params,
    episodeEpToken: String(i),
  }));
  await Promise.all([menu.prepareBatch(choices), menu.prepareBatch(choices)]);
  expect(peak).toBe(3);
  expect(load).toHaveBeenCalledTimes(9);
  expect(menu.state(choices[0])).toBe('failed');
  menu.clear();
});

it('reuses a recent track on explicit selection but refreshes a broken URL on retry', async () => {
  const load = vi.fn(async () => result);
  const menu = createAudioPreparation(load, 60000, 16);
  const signal = new AbortController().signal;
  await menu.resolve(params, signal);
  await menu.prepare(params);
  await menu.resolve(params, signal);
  expect(load).toHaveBeenCalledOnce();
  await menu.resolve(params, signal);
  expect(load).toHaveBeenCalledTimes(2);
  menu.clear();
});
