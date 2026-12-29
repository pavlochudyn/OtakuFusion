import { afterEach, expect, it, vi } from 'vitest';
import { runWatchStreamResolve } from './runWatchStreamResolve';
import type { WatchResolveOptions } from './useWatchStreamTypes';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
function setup() {
  vi.useFakeTimers();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'info').mockImplementation(() => {});
  const controller = new AbortController();
  const resolveAudio = vi.fn();
  const streamAnime = { id: '1', mal_id: null, title: 'Test' };
  const activeOpts: WatchResolveOptions = {
    animeId: '1',
    episodeId: '1',
    streamAnime,
    preferredLang: 'dub',
    playbackAudio: 'en',
    watchStreamProvider: 'hikka',
    streamLangRevision: 0,
    episodeDubStateKey: '1',
    resolveAudio,
  };
  const setters = {
    setStreamInfo: vi.fn(),
    setStreamUrl: vi.fn(),
    setBoundGenerationKey: vi.fn(),
    setSubtitles: vi.fn(),
    setThumbnail: vi.fn(),
    setBuffering: vi.fn(),
    setStreamLoadingMessage: vi.fn(),
    setResolveAttempted: vi.fn(),
    setError: vi.fn(),
    setErrorCode: vi.fn(),
  };
  const run = () =>
    runWatchStreamResolve({
      activeOpts,
      streamAnime,
      generationKey: '1',
      signal: controller.signal,
      providerJustChanged: false,
      resolvePreferredLang: 'dub',
      resolveLangRevision: 0,
      refs: {
        resolveOptsRef: { current: activeOpts },
        episodeEpTokenRef: { current: null },
        episodeHasDubRef: { current: true },
        lastResolveProviderRef: { current: null },
      },
      setters,
    });
  return { run, resolveAudio, setters, controller };
}
it.each([
  ['no_working_source|anikoto_dub_not_available', 1],
  ['watch_resolve_failed_404', 1],
  ['network unavailable', 2],
] as const)('limits attempts for %s', async (message, count) => {
  const { run, resolveAudio, setters } = setup();
  resolveAudio.mockRejectedValue(new Error(message));
  const task = run();
  await vi.advanceTimersByTimeAsync(60000);
  await task;
  expect(resolveAudio).toHaveBeenCalledTimes(count);
  expect(setters.setErrorCode).toHaveBeenCalledWith(message);
  expect(setters.setBuffering).toHaveBeenCalledWith(false);
});
it('does not silently play the wrong audio', async () => {
  const { run, resolveAudio, setters } = setup();
  resolveAudio.mockResolvedValue({ stream: { url: 'test', lang: 'sub' } });
  await run();
  expect(resolveAudio).toHaveBeenCalledOnce();
  expect(setters.setStreamUrl).not.toHaveBeenCalled();
  expect(setters.setErrorCode).toHaveBeenCalledWith(
    'no_working_source|audio_not_available'
  );
});
it('cancels the countdown on a new selection', async () => {
  const { run, resolveAudio, controller, setters } = setup();
  resolveAudio.mockRejectedValue(new Error('offline'));
  const task = run();
  await vi.advanceTimersByTimeAsync(500);
  controller.abort();
  await task;
  expect(resolveAudio).toHaveBeenCalledOnce();
  expect(setters.setErrorCode).not.toHaveBeenCalled();
});
