'use client';

import '@/components/ui/InitialLoader/InitialLoader.scss';
import { motionEnabled } from '@/components/ui/motionPreference';
import { hlsForVideo } from '@/features/player/ui/hooks/artplayer-hls/playerHlsSession';
import {
  embeddedIndex,
  switchEmbedded,
  shouldPrepareNext,
  type EmbeddedLang,
} from '../../lib/embedded-audio';
import { useRussianAudio } from '../../lib/russian-audio';
import { setPendingPlaybackResume } from '../../lib/playback-resume-pending';
import { useRef, useState, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { RemoteImage } from '@/components/ui/RemoteImage';
import { BANNER_SIZES } from '@/shared/utils/optimizable-image';
import { PlaybackBar } from './PlaybackBar';
import { Play } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { useWatchPlay } from './WatchPlayProvider';
import './WatchPlayShell.scss';

// Only request the playback engine on intent or when autoplay is requested.
const loadPlayer = () =>
  import('../watch-player-content/WatchPlayerContent').then(
    (module) => module.WatchPlayerContent
  );
const WatchPlayerContent = dynamic(loadPlayer, {
  ssr: false,
  loading: () => null,
});
function warmPlayer() {
  if (
    !(navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection?.saveData
  )
    void loadPlayer().catch(() => undefined);
}
export function WatchPlayShell({
  art,
  autoStart = false,
}: {
  art?: string;
  autoStart?: boolean;
}) {
  const { t } = useTranslation('common');
  const [started, start] = useState(autoStart);
  const { animeId, watch, onEpisodeWatched, showErrorBlock } = useWatchPlay();

  const {
    buffering,
    retryStream,
    streamLoadingMessage,
    streamUrl,
    subtitles,
    thumbnail,
    episodeId,
    episodes,
    setEpisodeId,
    animeInfo,
    activeEpisodeNum,
    streamInfo,
    servers,
    activeServerId,
    setActiveServerId,
    playerShellPending,
    watchStreamProvider,
    setWatchStreamProvider,
    playbackAudio,
    setPlaybackAudio,
    anikotoJapaneseEligible,
    anikotoEnglishEligible,
    streamOverlayMessage,
    hikkaLanguageMenuEligible,
  } = watch;

  const stage = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState<{
    url: string;
    ja: boolean;
    en: boolean;
    ru: boolean;
  } | null>(null);
  // Russian plays as an extra track of the stream that is already open. The choice
  // carries over to the next episode when its stream has the track too.
  const allowRussian = useRussianAudio();
  const [wantsRussian, setRussian] = useState(false);
  const originalTrack = useRef(0);
  const hasRussian =
    allowRussian && available?.url === streamUrl && available.ru;
  const russian = hasRussian && wantsRussian;
  function playRussian() {
    const hls = hlsForVideo(stage.current?.querySelector('video'));
    if (hls && hls.audioTrack !== embeddedIndex(hls, 'ru'))
      originalTrack.current = hls.audioTrack;
    return switchEmbedded(hls, 'ru');
  }
  function leaveRussian() {
    setRussian(false);
    const hls = hlsForVideo(stage.current?.querySelector('video'));
    if (russian && hls) hls.audioTrack = originalTrack.current;
  }
  const lastWarm = useRef({ key: '', at: 0 });
  function embedded(lang: EmbeddedLang, apply: boolean) {
    if (buffering || !streamUrl) return false;
    if (lang === 'ru') {
      if (!apply) return hasRussian;
      if (!hasRussian || !playRussian()) return false;
      setRussian(true);
      return true;
    }
    if (playbackAudio === 'uk') return false;
    const hls = hlsForVideo(stage.current?.querySelector('video'));
    if (!apply) return embeddedIndex(hls, lang) >= 0;
    if (!switchEmbedded(hls, lang)) return false;
    setRussian(false);
    watch.selectEmbeddedAudio(lang);
    return true;
  }
  const frame = useRef<HTMLCanvasElement>(null);
  const [readyUrl, ready] = useState<string | null>(null);
  if (readyUrl && readyUrl !== streamUrl) ready(null);
  const loading =
    started &&
    (buffering ||
      (!streamOverlayMessage &&
        !showErrorBlock &&
        (!streamUrl || readyUrl !== streamUrl)));
  // The still stays up until the first frame, so a press never leads to a black screen.
  const [covered, uncover] = useState(true);
  if (covered && started && !loading) uncover(false);
  const capture = useCallback(() => {
    const canvas = frame.current;
    const video = stage.current?.querySelector('video');
    if (
      !canvas ||
      !video ||
      video.readyState < 2 ||
      !video.videoWidth ||
      !motionEnabled()
    )
      return;
    const ratio = Math.min(1, 1280 / video.videoWidth);
    canvas.width = Math.round(video.videoWidth * ratio);
    canvas.height = Math.round(video.videoHeight * ratio);
    try {
      canvas
        .getContext('2d')
        ?.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.dataset.captured = 'true';
    } catch {
      delete canvas.dataset.captured;
    }
  }, []);
  const remember = useCallback(() => {
    capture();
    const video = stage.current?.querySelector('video');
    if (video && episodeId && !video.ended && video.currentTime >= 2)
      setPendingPlaybackResume(
        animeId,
        episodeId,
        video.currentTime,
        activeEpisodeNum
      );
  }, [animeId, episodeId, activeEpisodeNum, capture]);
  const seriesTitle = animeInfo?.title ?? '';
  const posterUrl = animeInfo?.poster;
  // The shell is keyed by title. Late gallery artwork must not replace the launch still.
  const [launchArt, setCover] = useState(art || posterUrl);

  const sourceKey = JSON.stringify([
    animeId,
    episodeId,
    playbackAudio,
    playbackAudio === 'uk' ? watch.selectedDubToken : null,
  ]);
  const [results, record] = useState<Record<string, 'playing' | 'failed'>>({});
  const report = useCallback(
    (status: 'playing' | 'failed') =>
      record((previous) =>
        previous[sourceKey] === status
          ? previous
          : { ...previous, [sourceKey]: status }
      ),
    [sourceKey]
  );
  const failed = useCallback(() => report('failed'), [report]);
  const retrySelection = useCallback(() => {
    record((previous) => {
      const updated = { ...previous };
      delete updated[sourceKey];
      return updated;
    });
    retryStream();
  }, [sourceKey, retryStream]);
  useEffect(() => {
    if (!buffering && !streamUrl && streamOverlayMessage) {
      const timer = setTimeout(failed, 250);
      return () => clearTimeout(timer);
    }
  }, [buffering, streamUrl, streamOverlayMessage, failed]);
  return (
    <div className="watch-play-shell">
      <PlaybackBar
        embeddedAvailable={
          available && available.url === streamUrl
            ? { ...available, ru: hasRussian }
            : { en: false, ja: false, ru: false }
        }
        russian={russian}
        leaveRussian={leaveRussian}
        embedded={embedded}
        phase={
          showErrorBlock || (streamOverlayMessage && !buffering)
            ? 'failed'
            : buffering || !streamUrl
              ? 'processing'
              : loading
                ? 'buffering'
                : 'ready'
        }
        beforeSwitch={remember}
        onEpisode={(id) => {
          if (id !== episodeId) {
            capture();
            setEpisodeId(id);
          }
        }}
        results={results}
      />
      <div
        ref={stage}
        className="watch-play-shell__stage"
        data-loading={loading}
        onWaitingCapture={(event) => {
          if (event.target instanceof HTMLVideoElement && !event.target.paused)
            ready(null);
        }}
        onCanPlayCapture={(event) => {
          if (event.target instanceof HTMLVideoElement && streamUrl) {
            ready(streamUrl);
            report('playing');
          }
        }}
        onEndedCapture={capture}
        onLoadedMetadataCapture={(event) => {
          const video = event.target;
          if (video instanceof HTMLVideoElement && streamUrl) {
            const hls = hlsForVideo(video);
            const base = playbackAudio === 'uk' ? null : playbackAudio;
            setAvailable({
              url: streamUrl,
              en: !!base && embeddedIndex(hls, 'en') >= 0,
              ja: !!base && embeddedIndex(hls, 'ja') >= 0,
              ru: embeddedIndex(hls, 'ru') >= 0,
            });
            if (base) switchEmbedded(hls, base);
            if (allowRussian && wantsRussian) playRussian();
          }
        }}
        onTimeUpdateCapture={(event) => {
          const video = event.target;
          if (
            !(video instanceof HTMLVideoElement) ||
            video.paused ||
            video.seeking ||
            buffering ||
            !streamUrl ||
            document.hidden
          )
            return;
          if (
            !shouldPrepareNext(
              video.currentTime,
              video.duration,
              video.playbackRate
            )
          )
            return;
          const now = Date.now();
          if (
            lastWarm.current.key === sourceKey &&
            now - lastWarm.current.at < 60000
          )
            return;
          lastWarm.current = { key: sourceKey, at: now };
          watch.prepareNextEpisode();
        }}
        onPlayingCapture={(event) => {
          if (
            event.target instanceof HTMLVideoElement &&
            streamUrl &&
            !buffering
          ) {
            ready(streamUrl);
            report('playing');
          }
        }}
        onErrorCapture={(event) => {
          if (
            event.target instanceof HTMLVideoElement &&
            event.target.error &&
            event.target.error.code !== 1
          )
            report('failed');
        }}
      >
        {launchArt && covered && (
          <RemoteImage
            key={launchArt}
            src={launchArt}
            priority
            onError={() =>
              setCover(launchArt === posterUrl ? undefined : posterUrl)
            }
            sizes={BANNER_SIZES}
            fill
            alt=""
            className="way-launch-art"
            data-started={started || undefined}
            onLoad={({ currentTarget }) => {
              currentTarget.dataset.ready = 'true';
            }}
          />
        )}
        {!started ? (
          <button
            className="av-launch"
            type="button"
            onFocus={warmPlayer}
            onPointerEnter={warmPlayer}
            onPointerDown={warmPlayer}
            onClick={() => start(true)}
            aria-label={t('watch.watchTitle', { title: seriesTitle })}
          >
            <span>
              <Play
                aria-hidden
                fill="currentColor"
                strokeWidth={1.5}
                size={29}
              />
            </span>
          </button>
        ) : (
          <WatchPlayerContent
            selectionKey={sourceKey}
            waiting={loading}
            errorCode={watch.streamErrorCode}
            onSourceFailure={failed}
            onBeforeRecovery={remember}
            retryStream={retrySelection}
            retryDub={watch.retryDub}
            animeId={animeId}
            buffering={buffering}
            streamUrl={streamUrl}
            subtitles={subtitles}
            thumbnail={thumbnail}
            episodeId={episodeId}
            episodes={episodes}
            setEpisodeId={setEpisodeId}
            onEpisodeWatched={onEpisodeWatched}
            animeInfo={animeInfo}
            episodeNum={activeEpisodeNum}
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
            showErrorBlock={showErrorBlock}
            playerShellPending={playerShellPending}
            streamOverlayMessage={streamOverlayMessage}
            hikkaLanguageMenuEligible={hikkaLanguageMenuEligible}
          />
        )}
        <canvas
          aria-hidden
          ref={frame}
          className="way-last-frame"
          onTransitionEnd={(event) => {
            if (!loading && event.propertyName === 'opacity') {
              delete event.currentTarget.dataset.captured;
              event.currentTarget.width = 1;
            }
          }}
        />
        {loading && (
          <div
            role="status"
            aria-label={t('actions.loading')}
            className="way-player-loading"
          >
            <span className="way-progress" aria-hidden />
            {streamLoadingMessage && <small>{streamLoadingMessage}</small>}
          </div>
        )}
      </div>
    </div>
  );
}
