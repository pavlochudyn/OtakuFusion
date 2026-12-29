import { resolveWatchStream } from '@/features/watch/lib/resolve-watch-stream';
import { applyResolveSuccess } from '@/features/watch/hooks/mapResolveToPlayerState';
import { getWatchResolveErrorMessage } from '@/features/watch/hooks/watchResolveErrorMessages';
import {
  clearStoredServerHint,
  runWatchResolveAutoRetry,
  shouldAutoRetryWatchResolve,
  isMissingAudio,
} from '@/features/watch/hooks/watchResolveRetry';

import { buildWatchResolveParams } from './buildWatchResolveParams';
import type {
  WatchResolveOptions,
  WatchStreamAnimeMeta,
  WatchStreamResolveRefs,
  WatchStreamResolveSetters,
} from './useWatchStreamTypes';

interface RunWatchStreamResolveParams {
  activeOpts: WatchResolveOptions;
  streamAnime: WatchStreamAnimeMeta;
  generationKey: string;
  signal: AbortSignal;
  providerJustChanged: boolean;
  resolvePreferredLang: 'sub' | 'dub';
  resolveLangRevision: number;
  refs: WatchStreamResolveRefs;
  setters: WatchStreamResolveSetters;
}

export async function runWatchStreamResolve({
  activeOpts,
  streamAnime,
  generationKey,
  signal,
  providerJustChanged,
  resolvePreferredLang,
  resolveLangRevision,
  refs,
  setters,
}: RunWatchStreamResolveParams): Promise<void> {
  const sp = activeOpts.watchStreamProvider;
  const applySuccessCtx = {
    resolveOptsRef: refs.resolveOptsRef,
    resolveLangRevision,
    watchStreamProvider: sp,
    setStreamInfo: setters.setStreamInfo,
    setStreamUrl: setters.setStreamUrl,
    setBoundGenerationKey: setters.setBoundGenerationKey,
    setSubtitles: setters.setSubtitles,
    setThumbnail: setters.setThumbnail,
  };

  const runResolveAttempt = async (): Promise<void> => {
    const opts = refs.resolveOptsRef.current;
    const episodeNumber = Number(activeOpts.episodeId);
    if (!Number.isFinite(episodeNumber) || episodeNumber <= 0) {
      throw new Error('Invalid episode number.');
    }

    const preferredLang = resolvePreferredLang ?? opts?.preferredLang ?? 'sub';
    const resolveParams = buildWatchResolveParams(
      activeOpts,
      streamAnime,
      preferredLang,
      refs
    );

    const result = await (activeOpts.resolveAudio ?? resolveWatchStream)(
      resolveParams,
      signal
    );
    if (
      !result.stream?.url?.trim() ||
      (activeOpts.playbackAudio !== 'uk' &&
        (result.fallback?.applied || result.stream.lang !== preferredLang))
    ) {
      throw new Error('no_working_source|audio_not_available');
    }
    if (signal.aborted) return;
    applyResolveSuccess(result, generationKey, resolveParams, applySuccessCtx);
  };

  const reportResolveError = (err: unknown) => {
    if (err instanceof Error && isMissingAudio(err.message)) {
      console.info('Watch stream not available for selection:', err);
    } else {
      console.error('Error resolving watch stream:', err);
    }
    const raw =
      err instanceof Error && typeof err.message === 'string'
        ? err.message.trim()
        : 'unknown';
    setters.setErrorCode(raw);
    setters.setError(getWatchResolveErrorMessage(err));
  };

  try {
    await runResolveAttempt();
  } catch (firstErr) {
    if (signal.aborted) return;
    if (!shouldAutoRetryWatchResolve(firstErr)) {
      if (activeOpts.retryDub?.()) return;
      reportResolveError(firstErr);
      return;
    }

    try {
      await runWatchResolveAutoRetry({
        signal,
        providerJustChanged,
        watchStreamProvider: activeOpts.watchStreamProvider,
        localAnimeId: activeOpts.animeId,
        setStreamLoadingMessage: setters.setStreamLoadingMessage,
        runResolveAttempt,
      });
    } catch (retryErr) {
      if (signal.aborted) return;
      if (activeOpts.retryDub?.()) return;
      reportResolveError(retryErr);
    }
  } finally {
    if (!signal.aborted) {
      setters.setStreamLoadingMessage(null);
      setters.setBuffering(false);
      setters.setResolveAttempted(true);
    }
  }
}

export function trackProviderChange(
  sp: WatchResolveOptions['watchStreamProvider'],
  _animeId: string,
  refs: WatchStreamResolveRefs
): boolean {
  const providerJustChanged =
    refs.lastResolveProviderRef.current != null &&
    refs.lastResolveProviderRef.current !== sp;
  refs.lastResolveProviderRef.current = sp;
  if (providerJustChanged) {
    clearStoredServerHint();
  }
  return providerJustChanged;
}
