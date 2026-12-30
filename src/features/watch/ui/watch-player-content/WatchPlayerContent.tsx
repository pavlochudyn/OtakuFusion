import { useCallback, useEffect, useMemo, useState } from 'react';
import { Player } from '@/features/player';
import type { SubtitleItem } from '@/shared/types/PlayerTypes';
import type { StreamingData } from '@/shared/types/StreamingTypes';
import type { AnimeData } from '@/shared/types/animeDetailsTypes';
import type { EpisodesTypes } from '@/shared/types/EpisodesListTypes';
import type { ServerInfo } from '@/shared/types/GlobalAnimeTypes';
import type { WatchPlaybackAudio } from '@/features/watch/lib/playback-audio';
import type { WatchStreamProvider } from '@/features/watch/lib/watch-provider';
import { useTranslation } from '@/i18n/useTranslation';
import { AudioLines, CircleAlert, RotateCw } from 'lucide-react';
import { isMissingAudio } from '../../hooks/watchResolveRetry';
import { resolveWatchPlayerPhase } from './resolveWatchPlayerPhase';
import './WatchPlayerContent.scss';

type WatchPlayerContentProps = {
  selectionKey: string;
  waiting: boolean;
  errorCode: string | null;
  onBeforeRecovery?: () => void;
  onSourceFailure?: () => void;
  retryStream?: () => void;
  retryDub?: () => boolean;
  animeId: string;
  buffering: boolean;
  streamUrl: string | null;
  subtitles: SubtitleItem[] | null;
  thumbnail: string | null;
  episodeId: string | null;
  episodes: EpisodesTypes[] | null;
  setEpisodeId: (episodeId: string | null) => void;
  onEpisodeWatched: (episodeId: string) => void;
  animeInfo: AnimeData | null;
  episodeNum: number | null;
  streamInfo: StreamingData | null;
  servers: ServerInfo[] | null;
  activeServerId: string | null;
  setActiveServerId: (id: string | null) => void;
  watchStreamProvider: WatchStreamProvider;
  setWatchStreamProvider: (p: WatchStreamProvider) => void;
  playbackAudio: WatchPlaybackAudio;
  setPlaybackAudio: (audio: WatchPlaybackAudio) => void;
  anikotoJapaneseEligible: boolean;
  anikotoEnglishEligible: boolean;
  showErrorBlock: boolean;
  playerShellPending: boolean;
  streamOverlayMessage: { title: string; subtitle: string } | null;
  hikkaLanguageMenuEligible: boolean;
};

export const WatchPlayerContent = ({
  selectionKey,
  waiting,
  errorCode,
  onBeforeRecovery,
  onSourceFailure,
  retryStream,
  retryDub,
  animeId,
  buffering,
  streamUrl,
  subtitles,
  thumbnail,
  episodeId,
  episodes,
  setEpisodeId,
  onEpisodeWatched,
  animeInfo,
  streamInfo,
  servers,
  activeServerId,
  setActiveServerId,
  watchStreamProvider,
  setWatchStreamProvider,
  playbackAudio,
  setPlaybackAudio,
  anikotoJapaneseEligible,
  anikotoEnglishEligible,
  showErrorBlock,
  episodeNum,
  playerShellPending,
  streamOverlayMessage,
  hikkaLanguageMenuEligible,
}: WatchPlayerContentProps) => {
  const streamKey = useMemo(
    () =>
      `${selectionKey}:${animeId}:${episodeId ?? ''}:${watchStreamProvider}:${playbackAudio}:${activeServerId ?? ''}:${streamUrl ?? ''}`,
    [
      selectionKey,
      animeId,
      episodeId,
      watchStreamProvider,
      playbackAudio,
      activeServerId,
      streamUrl,
    ]
  );

  const { t } = useTranslation('common');
  const missing = !streamUrl && isMissingAudio(errorCode ?? '');
  const language = t(
    playbackAudio === 'ja'
      ? 'watch.audioJapanese'
      : playbackAudio === 'en'
        ? 'watch.audioEnglish'
        : 'watch.audioUkrainian'
  );
  const [builtinErrorStreamKey, setBuiltinErrorStreamKey] = useState<
    string | null
  >(null);
  const hasBuiltinError = builtinErrorStreamKey === streamKey;

  const handleBuiltinError = useCallback(() => {
    onBeforeRecovery?.();
    onSourceFailure?.();
    if (!retryDub?.()) setBuiltinErrorStreamKey(streamKey);
  }, [streamKey, retryDub, onBeforeRecovery, onSourceFailure]);

  const retry = useCallback(() => {
    setBuiltinErrorStreamKey(null);
    retryStream?.();
  }, [retryStream]);
  const phase = resolveWatchPlayerPhase({
    playerShellPending,
    buffering,
    streamUrl,
    showErrorBlock,
    hasBuiltinError,
    streamOverlayMessage,
  });

  useEffect(() => {
    if (!waiting || phase === 'error') return;
    const timeout = window.setTimeout(() => {
      onSourceFailure?.();
      setBuiltinErrorStreamKey(streamKey);
    }, 35000);
    return () => window.clearTimeout(timeout);
  }, [waiting, phase, streamKey, onSourceFailure]);
  return (
    <div className="watch-player-content">
      <div className="watch-player-content__frame">
        {phase === 'playing' && (
          <div className="watch-player-content__player">
            <Player
              localAnimeId={animeId}
              streamUrl={streamUrl as string}
              subtitles={subtitles}
              thumbnail={thumbnail}
              episodeId={episodeId}
              episodes={episodes}
              playNext={(id) => setEpisodeId(id)}
              onEpisodeWatched={onEpisodeWatched}
              animeInfo={animeInfo}
              episodeNum={episodeNum}
              streamInfo={streamInfo}
              servers={servers}
              activeServerId={activeServerId}
              setActiveServerId={setActiveServerId}
              watchStreamProvider={watchStreamProvider}
              setWatchStreamProvider={setWatchStreamProvider}
              playbackAudio={playbackAudio}
              setPlaybackAudio={setPlaybackAudio}
              anikotoJapaneseEligible={anikotoJapaneseEligible}
              anikotoEnglishEligible={anikotoEnglishEligible}
              onPlaybackError={handleBuiltinError}
              hikkaLanguageMenuEligible={hikkaLanguageMenuEligible}
            />
          </div>
        )}

        {phase === 'error' && (
          <div role="alert" className="watch-player-content__error">
            {missing ? <AudioLines aria-hidden /> : <CircleAlert aria-hidden />}
            <strong className="watch-player-content__error-title">
              {missing
                ? t('player.missingAudio', { language })
                : t('player.loadFailure')}
            </strong>
            <span className="watch-player-content__error-sub">
              {t('player.switchHint')}
            </span>
            {retryStream && (
              <button type="button" className="way-retry" onClick={retry}>
                <RotateCw size={15} aria-hidden /> {t('actions.retry')}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
