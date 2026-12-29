import { dubSelection, dubKey } from '../lib/dub-groups';
import { useCallback, useEffect } from 'react';
import { createAudioPreparation } from './watch-stream/audioPreparation';
import { buildWatchResolveParams } from './watch-stream/buildWatchResolveParams';
import { isWatchResolveBlocked } from './watch-stream/watchStreamResolveGuards';
import {
  playbackAudioToStreamLang,
  type WatchPlaybackAudio,
} from '../lib/playback-audio';
import {
  findNextWatchEpisode,
  findWatchEpisode,
} from '@/features/watch/lib/watch-play-episode-utils';
import { useMemo, useState, useSyncExternalStore } from 'react';

import type { UseWatchReturn } from '@/shared/types/UseWatchReturn';
import { useWatchAnime } from './useWatchAnime';
import { useWatchStream } from './useWatchStream';
import { useWatchProviderState } from './useWatchProviderState';
import { useWatchStreamLang } from './useWatchStreamLang';
import { useWatchDubFallback } from './useWatchDubFallback';
import { useWatchStreamOverlay } from './useWatchStreamOverlay';
import {
  computePlayerShellPending,
  selectActiveEpisodeNum,
} from './use-watch/watchCatalogSelectors';
import { useWatchResolveOptions } from './use-watch/useWatchResolveOptions';
import { useWatchOppositePrefetch } from './use-watch/useWatchOppositePrefetch';
import { useWatchCatalogProviderFallback } from './useWatchCatalogProviderFallback';
import { readContinueWatchingPlaybackPrefs } from '@/features/watch/lib/read-continue-watching-playback-prefs';

import { useRestoreContinueWatchingPlayback } from './useRestoreContinueWatchingPlayback';
import { useAnikotoAudioAvailability } from './useAnikotoAudioAvailability';
import {
  isAnikotoMatchPending,
  resolveStartupPlaybackAudio,
} from '@/features/watch/lib/playback-audio';

export function useWatch(
  animeId: string,
  initialEpisodeId: string | undefined
): UseWatchReturn {
  const continuePlaybackPrefs = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return readContinueWatchingPlaybackPrefs(animeId, initialEpisodeId);
  }, [animeId, initialEpisodeId]);

  const {
    watchStreamProvider,
    setWatchStreamProvider,
    playbackAudio,
    setEmbeddedAudio,
    setPlaybackAudio,
    streamLangRevision,
    setStreamLangRevision,
  } = useWatchProviderState(
    animeId,
    continuePlaybackPrefs?.watchStreamProvider,
    continuePlaybackPrefs?.playbackAudio
  );

  const anime = useWatchAnime(animeId, initialEpisodeId, watchStreamProvider);
  const anikotoAudio = useAnikotoAudioAvailability(anime.animeInfo);
  const startupAudio = resolveStartupPlaybackAudio({
    selected: playbackAudio,
    matchStatus: anikotoAudio.status,
    hasJapanese: anikotoAudio.japanese,
    hasEnglish: anikotoAudio.english,
    hikkaEligible: anime.hikkaLanguageMenuEligible,
  });
  const scope = JSON.stringify([animeId, anime.episodeId]);
  // The selected language can change while the original master stays mounted.
  const [pinned, setPinned] = useState<{
    scope: string;
    revision: number;
    source: WatchPlaybackAudio;
  } | null>(null);
  const activePin =
    pinned?.scope === scope && pinned.revision === streamLangRevision
      ? pinned
      : null;
  const effectivePlaybackAudio = activePin ? playbackAudio : startupAudio;
  const sourceAudio = activePin?.source ?? effectivePlaybackAudio;
  if (pinned && pinned.scope !== scope) setPinned(null);
  function selectEmbeddedAudio(audio: 'en' | 'ja') {
    setPinned({ scope, revision: streamLangRevision, source: sourceAudio });
    setEmbeddedAudio(audio);
  }
  const anikotoMatchPending = isAnikotoMatchPending({
    audio: sourceAudio,
    matchStatus: anikotoAudio.status,
  });

  const dubFromTv = anime.animeInfo?.animeInfo?.tvInfo?.has_dub ?? 0;

  const {
    activeServerId,
    setActiveServerId,
    servers,
    resolverLang,
    episodeDubStateKey,
    episodeHasDubForResolve,
    onPlaybackLangResolved,
    userChoseDub,
  } = useWatchStreamLang({
    animeId,
    watchStreamProvider,
    episodeId: anime.episodeId,
    episodes: anime.episodes,
    dubFromTv,
    setStreamLangRevision,
    initialStreamLang: continuePlaybackPrefs?.streamLang,
  });

  useRestoreContinueWatchingPlayback({
    animeId,
    episodeId: anime.episodeId,
    urlEpisodeId: initialEpisodeId,
    skipRestore: continuePlaybackPrefs != null,
    setWatchStreamProvider,
    setActiveServerId,
    setPlaybackAudio,
  });

  const playerShellPending = computePlayerShellPending({
    animeInfoLoading: anime.animeInfoLoading,
    episodes: anime.episodes,
    episodeId: anime.episodeId,
  });

  const watchResolveOptions = useWatchResolveOptions({
    animeId,
    anime,
    watchStreamProvider,
    playbackAudio: sourceAudio,
    anikotoMatchPending,
    streamLangRevision,
    resolverLang,
    episodeHasDubForResolve,
    episodeDubStateKey,
    onPlaybackLangResolved,
  });

  const [dub, setDub] = useState<{ animeId: string; key: string } | null>(null);
  const [failed, setFailed] = useState<{ scope: string; tokens: string[] }>({
    scope: '',
    tokens: [],
  });
  const variants = findWatchEpisode(
    anime.episodes,
    anime.episodeId
  )?.dubOptions;
  const { current, backup } = dubSelection(
    variants,
    dub?.animeId === animeId ? dub.key : null,
    watchResolveOptions.episodeEpToken ?? null,
    failed.scope === scope ? failed.tokens : []
  );
  const selectedDubToken =
    current?.token ?? watchResolveOptions.episodeEpToken ?? null;
  const selectDub = (token: string) => {
    const choice = variants?.find((v) => v.token === token);
    if (!choice) return;
    setDub({ animeId, key: dubKey(choice.team) });
    setPlaybackAudio('uk');
  };
  const retryDub = useCallback(() => {
    // Limit automatic failover to one alternate source within this team.
    if (
      failed.scope === scope &&
      variants?.some(
        (v) =>
          failed.tokens.includes(v.token) &&
          current &&
          dubKey(v.team) === dubKey(current.team)
      )
    )
      return false;
    if (effectivePlaybackAudio !== 'uk' || !selectedDubToken || !backup)
      return false;
    setFailed((prev) => ({
      scope,
      tokens: [
        ...new Set([
          ...(prev.scope === scope ? prev.tokens : []),
          selectedDubToken,
        ]),
      ],
    }));
    return true;
  }, [
    scope,
    selectedDubToken,
    backup,
    effectivePlaybackAudio,
    failed,
    variants,
    current,
  ]);
  const [preparation] = useState(() =>
    createAudioPreparation(undefined, 60000, 16)
  );
  useSyncExternalStore(preparation.subscribe, preparation.version, () => 0);
  useEffect(() => () => preparation.clear(), [preparation, scope]);
  const [upNext] = useState(() => createAudioPreparation(undefined, 120000));
  useEffect(() => () => upNext.clear(), [upNext, animeId]);
  function canPrepare() {
    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    return (
      !document.hidden &&
      !connection?.saveData &&
      !connection?.effectiveType?.includes('2g')
    );
  }
  function prepareNextEpisode() {
    const meta = watchResolveOptions.streamAnime;
    if (!meta || !canPrepare() || isWatchResolveBlocked(watchResolveOptions))
      return;
    const next = findNextWatchEpisode(
      anime.episodes,
      findWatchEpisode(anime.episodes, anime.episodeId)
    );
    if (!next) return;
    const audio = effectivePlaybackAudio;
    const token = next.ep_token?.trim() || null;
    const choice =
      audio === 'uk'
        ? dubSelection(
            next.dubOptions,
            dub?.animeId === animeId ? dub.key : null,
            token,
            []
          ).current
        : null;
    const opts = {
      ...watchResolveOptions,
      episodeId: String(next.episode_no),
      episodeHasDub: next.hasDub ?? undefined,
      episodeEpToken: choice?.token ?? token,
      playbackAudio: audio,
    };
    upNext.prepare(
      buildWatchResolveParams(
        opts,
        meta,
        audio === 'uk' ? resolverLang : playbackAudioToStreamLang(audio)
      )
    );
  }
  function audioParams(audio: WatchPlaybackAudio, team?: string) {
    const meta = watchResolveOptions.streamAnime;
    if (!meta || isWatchResolveBlocked(watchResolveOptions)) return;
    const target =
      audio === 'uk' && team
        ? dubSelection(
            variants,
            team,
            null,
            failed.scope === scope ? failed.tokens : []
          ).current
        : undefined;
    if (team && !target) return;
    const opts = {
      ...watchResolveOptions,
      playbackAudio: audio,
      episodeEpToken: target?.token ?? watchResolveOptions.episodeEpToken,
    };
    return buildWatchResolveParams(
      opts,
      meta,
      audio === 'uk' ? resolverLang : playbackAudioToStreamLang(audio)
    );
  }
  function prepareAudio(audio: WatchPlaybackAudio, team?: string) {
    if (!canPrepare()) return;
    const params = audioParams(audio, team);
    if (params) preparation.prepare(params);
  }
  function prepareMenu(keys: string[]) {
    if (!canPrepare()) return;
    const params = keys
      .map((key) =>
        audioParams(
          key === 'en' || key === 'ja' ? key : 'uk',
          key.startsWith('uk:') ? key.slice(3) : undefined
        )
      )
      .filter((p) => p != null);
    void preparation.prepareBatch(params);
  }
  function audioState(audio: WatchPlaybackAudio, team?: string) {
    const params = audioParams(audio, team);
    return params ? preparation.state(params) : undefined;
  }
  const stream = useWatchStream({
    ...watchResolveOptions,
    resolveAudio: (params, signal) => {
      if (upNext.matches(params)) return upNext.resolve(params, signal);
      upNext.clear();
      return preparation.resolve(params, signal);
    },
    ...(effectivePlaybackAudio === 'uk' && current
      ? { episodeEpToken: current.token, retryDub }
      : {}),
  });
  const streamHardExhausted = useWatchDubFallback();

  useWatchCatalogProviderFallback({
    animeId,
    watchStreamProvider,
    error: anime.error,
    providerCatalogPending: anime.providerCatalogPending,
    setWatchStreamProvider,
  });

  useWatchOppositePrefetch({
    animeId,
    watchStreamProvider,
    animeInfo: anime.animeInfo,
    animeInfoLoading: anime.animeInfoLoading,
    streamUrl: stream.streamUrl,
    runDeferredOppositeProviderPrefetch:
      anime.runDeferredOppositeProviderPrefetch,
  });

  const { streamOverlayMessage, episodesForUi, totalEpisodesForUi } =
    useWatchStreamOverlay({
      playerShellPending,
      streamBuffering: stream.buffering,
      streamUrl: stream.streamUrl,
      streamResolveAttempted: stream.resolveAttempted,
      streamHardExhausted,
      catalogError: anime.error,
      streamError: stream.error,
      episodes: anime.episodes,
      totalEpisodes: anime.totalEpisodes ?? 0,
    });

  const activeEpisodeNum = useMemo(
    () => selectActiveEpisodeNum(anime.episodes, anime.episodeId),
    [anime.episodes, anime.episodeId]
  );

  const error = anime.error ?? stream.error ?? null;

  return {
    error,
    selectedDubToken,
    retryDub,
    retryStream: stream.retryStream,
    selectDub,
    prepareAudio,
    prepareMenu,
    stopMenu: preparation.stopBatch,
    audioState,
    prepareNextEpisode,
    selectEmbeddedAudio,
    buffering: stream.buffering,
    streamLoadingMessage: stream.streamLoadingMessage,
    streamInfo: stream.streamInfo,
    animeInfo: anime.animeInfo,
    episodes: episodesForUi,
    nextEpisodeSchedule: anime.nextEpisodeSchedule,
    animeInfoLoading: anime.animeInfoLoading,
    playerShellPending,
    totalEpisodes: totalEpisodesForUi,
    servers,
    streamUrl: stream.streamUrl,
    subtitles: stream.subtitles.length ? stream.subtitles : null,
    thumbnail: stream.thumbnail,
    episodeId: anime.episodeId,
    setEpisodeId: anime.setEpisodeId,
    activeEpisodeNum,
    activeServerId,
    setActiveServerId,
    watchStreamProvider,
    setWatchStreamProvider,
    playbackAudio: effectivePlaybackAudio,
    setPlaybackAudio,
    anikotoJapaneseEligible: anikotoAudio.japanese,
    anikotoEnglishEligible: anikotoAudio.english,
    streamErrorCode: stream.errorCode,
    streamOverlayMessage,
    hikkaLanguageMenuEligible: anime.hikkaLanguageMenuEligible,
    playbackLang: resolverLang,
  };
}
