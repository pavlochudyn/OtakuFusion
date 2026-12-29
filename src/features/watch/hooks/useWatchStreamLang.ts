import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type SetStateAction,
} from 'react';

import { computeHasAnyDub } from '@/features/watch/lib/computeHasAnyDub';
import type { WatchStreamProvider } from '@/features/watch/lib/watch-provider';
import type { EpisodesTypes } from '@/shared/types/EpisodesListTypes';
import type { ServerInfo } from '@/shared/types/GlobalAnimeTypes';
import {
  isWatchDubServerId,
  STORAGE_SERVER_TYPE,
  WATCH_SERVER_SUB_ID,
  watchServerIdFromLang,
} from '@/shared/data/servers';
import { episodeMatchesSelection } from '@/shared/utils/episodeUtils';

import { clampActiveServerId } from './watch-stream-lang/clampActiveServerId';
import type {
  LangState,
  UseWatchStreamLangResult,
} from './watch-stream-lang/watchStreamLangTypes';

export type { UseWatchStreamLangResult } from './watch-stream-lang/watchStreamLangTypes';

interface UseWatchStreamLangInput {
  animeId: string;
  watchStreamProvider: WatchStreamProvider;
  episodeId: string | null;
  episodes: EpisodesTypes[] | null;
  dubFromTv: number;
  setStreamLangRevision: React.Dispatch<React.SetStateAction<number>>;
  initialStreamLang?: 'sub' | 'dub';
}

export function useWatchStreamLang({
  animeId,
  watchStreamProvider,
  episodeId,
  episodes,
  dubFromTv,
  setStreamLangRevision,
  initialStreamLang,
}: UseWatchStreamLangInput): UseWatchStreamLangResult {
  const [langState, setLangState] = useState<LangState>(() => ({
    animeId,
    activeServerId: watchServerIdFromLang(
      initialStreamLang === 'dub' ? 'dub' : 'sub'
    ),
    userChoseDub: initialStreamLang === 'dub',
  }));
  const userChoseDubRef = useRef(false);
  const [previous, setPrevious] = useState({
    animeId,
    initialStreamLang,
    watchStreamProvider,
  });
  const resetting =
    previous.animeId !== animeId ||
    previous.initialStreamLang !== initialStreamLang ||
    previous.watchStreamProvider !== watchStreamProvider;
  if (resetting) {
    const dub =
      previous.watchStreamProvider === watchStreamProvider &&
      initialStreamLang === 'dub';
    setPrevious({ animeId, initialStreamLang, watchStreamProvider });
    setLangState({
      animeId,
      activeServerId: dub ? watchServerIdFromLang('dub') : WATCH_SERVER_SUB_ID,
      userChoseDub: dub,
    });
  }
  useEffect(() => {
    userChoseDubRef.current = langState.userChoseDub;
  }, [langState.userChoseDub]);

  const catalogHasDub = useMemo(
    () => computeHasAnyDub({ dubFromTv, episodes }),
    [dubFromTv, episodes]
  );

  const selectedEpisode = useMemo(() => {
    if (!episodeId || !episodes?.length) return undefined;
    return episodes.find((e) => episodeMatchesSelection(e, episodeId));
  }, [episodes, episodeId]);

  const episodeHasDubForResolve = useMemo((): boolean | undefined => {
    if (!selectedEpisode) return undefined;
    if (selectedEpisode.hasDub === true) return true;
    if (selectedEpisode.hasDub === false) return false;
    return undefined;
  }, [selectedEpisode]);

  const clampedServerId = clampActiveServerId(
    langState.activeServerId,
    langState.userChoseDub,
    watchStreamProvider,
    catalogHasDub,
    episodeHasDubForResolve
  );

  const activeServerId = clampedServerId;
  const prevClampedRef = useRef(clampedServerId);

  if (!resetting && clampedServerId !== langState.activeServerId) {
    setLangState({
      ...langState,
      activeServerId: clampedServerId,
      userChoseDub: false,
    });
  }

  useEffect(() => {
    if (prevClampedRef.current === clampedServerId) return;
    prevClampedRef.current = clampedServerId;
    setStreamLangRevision((n) => n + 1);
  }, [clampedServerId, setStreamLangRevision]);

  const resolverLang = useMemo<'sub' | 'dub'>(() => {
    if (watchStreamProvider === 'hikka') return 'sub';
    if (!isWatchDubServerId(activeServerId)) return 'sub';
    return 'dub';
  }, [watchStreamProvider, activeServerId]);

  const preferredLang = isWatchDubServerId(activeServerId) ? 'dub' : 'sub';

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(STORAGE_SERVER_TYPE, preferredLang);
  }, [preferredLang]);

  const servers = useMemo<ServerInfo[]>(
    () => [
      { type: 'sub', data_id: 1, server_id: 1, serverName: 'Japanese' },
      { type: 'dub', data_id: 2, server_id: 2, serverName: 'English' },
    ],
    []
  );

  const setActiveServerIdRaw = useCallback((id: string | null) => {
    setLangState((prev) => ({
      ...prev,
      activeServerId: id,
      userChoseDub: isWatchDubServerId(id),
    }));
  }, []);

  const setActiveServerId = useCallback(
    (value: SetStateAction<string | null>) => {
      setLangState((prev) => {
        const next =
          typeof value === 'function' ? value(prev.activeServerId) : value;
        return {
          ...prev,
          activeServerId: next,
          userChoseDub: isWatchDubServerId(next),
        };
      });
      setStreamLangRevision((n) => n + 1);
    },
    [setStreamLangRevision]
  );

  const onPlaybackLangResolved = useCallback(
    (lang: 'sub' | 'dub') => {
      setActiveServerIdRaw(watchServerIdFromLang(lang));
    },
    [setActiveServerIdRaw]
  );

  const episodeDubStateKey = useMemo(
    () =>
      `${episodeId ?? ''}:${selectedEpisode?.hasDub === true ? '1' : '0'}:${catalogHasDub ? '1' : '0'}`,
    [episodeId, selectedEpisode?.hasDub, catalogHasDub]
  );

  return {
    activeServerId,
    setActiveServerId,
    setActiveServerIdRaw,
    servers,
    resolverLang,
    episodeDubStateKey,
    episodeHasDubForResolve,
    onPlaybackLangResolved,
    userChoseDub: langState.userChoseDub,
    userChoseDubRef,
  };
}
