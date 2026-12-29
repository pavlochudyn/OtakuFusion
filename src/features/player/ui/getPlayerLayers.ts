import { createDesktopVideoToggleLayer } from './player-layers/desktopVideoToggleLayer';
import { createMobileInteractionLayers } from './player-layers/mobileInteractionLayers';
import { createNowPlayingLayer } from './player-layers/nowPlayingLayer';
import { createSkipIntroOutroLayer } from './player-layers/skipIntroOutroLayer';
import { createTracksPanelLayer } from './player-layers/tracksPanelLayer';

export function getPlayerLayers(userPausedRef: React.RefObject<boolean>) {
  return [
    createNowPlayingLayer(),
    createTracksPanelLayer(),
    ...createMobileInteractionLayers(userPausedRef),
    createDesktopVideoToggleLayer(userPausedRef),
    createSkipIntroOutroLayer(),
  ];
}
