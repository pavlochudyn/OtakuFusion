import { useCallback, useState } from 'react';
import type { WatchPlaybackAudio } from '@/features/watch/lib/playback-audio';
import {
  DEFAULT_WATCH_STREAM_PROVIDER,
  normalizeWatchStreamProvider,
  type WatchStreamProvider,
} from '@/features/watch/lib/watch-provider';

export function useWatchProviderState(
  animeId: string,
  initialProvider?: WatchStreamProvider,
  initialPlaybackAudio?: WatchPlaybackAudio
) {
  const [watchStreamProvider, setWatchStreamProviderState] =
    useState<WatchStreamProvider>(() =>
      initialProvider
        ? normalizeWatchStreamProvider(initialProvider)
        : DEFAULT_WATCH_STREAM_PROVIDER
    );
  const [streamLangRevision, setStreamLangRevision] = useState(0);
  const [playbackAudio, setPlaybackAudioState] = useState<WatchPlaybackAudio>(
    () => initialPlaybackAudio ?? 'ja'
  );
  const source = JSON.stringify([
    animeId,
    initialProvider,
    initialPlaybackAudio,
  ]);
  const [previous, setPrevious] = useState(source);
  if (previous !== source) {
    setPrevious(source);
    setWatchStreamProviderState(normalizeWatchStreamProvider(initialProvider));
    setPlaybackAudioState(initialPlaybackAudio ?? 'ja');
    setStreamLangRevision(0);
  }
  const setWatchStreamProvider = useCallback((next: WatchStreamProvider) => {
    const coerced = normalizeWatchStreamProvider(next);
    setWatchStreamProviderState((prev) => {
      if (prev === coerced) return prev;
      setStreamLangRevision((n) => n + 1);
      return coerced;
    });
  }, []);

  const setPlaybackAudio = useCallback((next: WatchPlaybackAudio) => {
    setPlaybackAudioState((prev) => {
      if (prev === next) return prev;
      setStreamLangRevision((n) => n + 1);
      return next;
    });
  }, []);

  return {
    watchStreamProvider,
    setWatchStreamProvider,
    playbackAudio,
    setEmbeddedAudio: setPlaybackAudioState,
    setPlaybackAudio,
    streamLangRevision,
    setStreamLangRevision,
  };
}
