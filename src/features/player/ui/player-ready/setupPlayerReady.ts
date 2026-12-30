import type Artplayer from 'artplayer';
import { getStreamHeaders } from '../playerStream';
import { handlePlayerKeydown } from '../playerKeydown';
import type { SubtitleItem } from '@/shared/types/PlayerTypes';
import type { StreamingData } from '@/shared/types/StreamingTypes';
import { attachPlaybackAutostart } from './attachPlaybackAutostart';
import { attachPlayerA11y } from './attachPlayerA11y';
import { attachSubtitleMenu } from './attachSubtitleMenu';
import { attachMobileSeekGestures } from './attachMobileSeekGestures';
import { attachPreviewThumbnail } from './attachPreviewThumbnail';
import { attachIdleChromeHide } from './attachIdleChromeHide';
import { attachFullscreen } from './attachFullscreen';
import { attachNetflixTracksPanel } from '../netflix-tracks/attachNetflixTracksPanel';
import { attachPlaybackQualityTracks } from '../netflix-tracks/attachPlaybackQualityTracks';
import { bindSafePictureInPicture } from '../player-pip/safePictureInPicture';

export function setupPlayerReady(
  art: Artplayer,
  thumbnail: string | null,
  userPausedRef: React.RefObject<boolean>,
  artRef: React.RefObject<HTMLDivElement | null>,
  subtitles: SubtitleItem[] | null,
  streamLang: 'sub' | 'dub' | null,
  streamInfo: StreamingData | null | undefined,
  streamUrl: string | null | undefined,
  resumeTargetSeconds?: number
): void {
  const assetRequestHeaders = getStreamHeaders(
    streamInfo ?? null,
    streamUrl ?? null
  );

  attachPlaybackAutostart(art, userPausedRef, artRef, { resumeTargetSeconds });
  bindSafePictureInPicture(art.video);
  const clearPlayerA11y = attachPlayerA11y(art);
  attachPreviewThumbnail(art, thumbnail, assetRequestHeaders);
  attachSubtitleMenu(art, subtitles, streamLang, assetRequestHeaders);
  const clearTracksPanel = attachNetflixTracksPanel(art);
  const clearQualityTracks = attachPlaybackQualityTracks(
    art,
    streamInfo ?? null,
    streamUrl
  );
  const clearIdleChromeHide = attachIdleChromeHide(art);
  attachMobileSeekGestures(art);
  const clearFullscreen = attachFullscreen(art);

  const onKeydown = (event: KeyboardEvent) => {
    handlePlayerKeydown(event, art);
  };
  document.addEventListener('keydown', onKeydown);

  art.on('destroy', () => {
    document.removeEventListener('keydown', onKeydown);
    clearPlayerA11y();
    clearTracksPanel();
    clearQualityTracks();
    clearIdleChromeHide();
    clearFullscreen();
  });
}
