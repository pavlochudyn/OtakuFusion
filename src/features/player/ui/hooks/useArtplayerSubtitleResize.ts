import {applyCaptionStyle} from '../playback-preferences/captionStyle';
import type Artplayer from 'artplayer';

type ArtplayerWithSubtitleRaf = Artplayer & { __subtitleResizeRaf?: number };

/** Adaptive subtitle size when player dimensions change. */
export function attachArtplayerSubtitleResize(art: Artplayer) {
  art.on('resize', () => {
    const typed = art as ArtplayerWithSubtitleRaf;
    if (typed.__subtitleResizeRaf) {
      cancelAnimationFrame(typed.__subtitleResizeRaf);
    }
    typed.__subtitleResizeRaf = requestAnimationFrame(() => {
      applyCaptionStyle(art);
    });
  });
}

export function clearArtplayerSubtitleResizeRaf(instance: Artplayer) {
  const resizeRaf = (instance as ArtplayerWithSubtitleRaf).__subtitleResizeRaf;
  if (resizeRaf) {
    cancelAnimationFrame(resizeRaf);
    (instance as ArtplayerWithSubtitleRaf).__subtitleResizeRaf = undefined;
  }
}
